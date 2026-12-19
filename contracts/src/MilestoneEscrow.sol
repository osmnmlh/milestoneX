// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title MilestoneEscrow v1 — one escrow + rights ledger per project, native testnet MON.
/// @notice Investor offer -> founder acceptance -> exact deposit. Every investor approves only their
///         own tranche; once a phase's minimum approval budget is reached the approved tranches are
///         irrevocably payable and each is settled individually (no loops over investors). Rights are
///         non-transferable testnet units, not legal equity, and vest atomically with each payout.
///         See docs/CONTRACT_SPEC.md (D2–D45).
contract MilestoneEscrow is ReentrancyGuard {
    // ───────────────────────── types ─────────────────────────
    enum State {
        Funding, // offers can be proposed / accepted / funded
        Active, // work open, waiting for the founder's evidence
        Review, // evidence submitted, investors decide
        Completed,
        Failed, // delivery missed or approval threshold missed
        Cancelled // founder stopped the project
    }

    enum OfferStatus {
        Proposed,
        Accepted,
        Funded,
        Closed
    }

    enum End {
        None,
        Completed,
        Failed,
        Cancelled
    }

    struct Config {
        string name;
        string metadataURI;
        address founder;
        uint64 fundingDeadline;
        uint64 reviewWindow; // seconds, same for every phase
        uint256[] minApprovals; // wei, per phase: minimum approved budget that makes approvals payable
        uint64[] submitDeadlines; // per phase, strictly after the funding deadline
    }

    struct Position {
        address investor;
        OfferStatus status;
        bool exited;
        uint8 approvedCount; // consecutive phases approved from phase 0
        uint64 expiry;
        uint256 rights; // reserved units (parts per RIGHTS_TOTAL)
        uint256 rightsVested;
        uint256 total; // exact agreed deposit
        uint256 paid; // settled to founder
        uint256[] cum; // cumulative tranche amounts, length phaseCount + 1
    }

    // ───────────────────────── constants / config ─────────────────────────
    uint256 public constant RIGHTS_TOTAL = 1_000_000; // 100% of project units
    uint256 public constant MAX_PHASES = 12;
    uint256 public constant EXIT_FEE_FIRST_BPS = 500;
    uint256 public constant EXIT_FEE_LAST_BPS = 100;
    uint256 private constant BPS = 10_000;

    string public name;
    string public metadataURI;
    address public immutable founder;
    uint64 public immutable fundingDeadline;
    uint64 public immutable reviewWindow;
    uint256 public immutable phaseCount;
    uint256[] private _minApprovals;
    uint64[] private _submitDeadlines;

    // ───────────────────────── state ─────────────────────────
    Position[] private _positions;
    mapping(uint256 id => mapping(uint256 phase => bool)) public approved;
    mapping(uint256 id => mapping(uint256 phase => bool)) public settled;
    mapping(uint256 phase => uint256) public phaseApproved;
    mapping(uint256 phase => bool) public thresholdReached;
    mapping(address investor => uint256) public rightsOf; // vested units

    bool public workStarted;
    bool public reviewing;
    uint256 public phase; // current phase index; == phaseCount when completed
    uint64 public reviewEnd;
    End public ended;

    uint256 public totalDeposited;
    uint256 public totalPaid;
    uint256 public totalRefunded;
    uint256 public feesAccrued;
    uint256 public feesClaimed;
    uint256 public rightsReserved; // accepted but unvested
    uint256 public rightsVested;

    // ───────────────────────── events / errors ─────────────────────────
    event OfferProposed(
        uint256 indexed id, address indexed investor, uint256 total, uint256 rights, uint64 expiry
    );
    event OfferAccepted(uint256 indexed id, address indexed investor, uint256 rights);
    event OfferClosed(uint256 indexed id, address indexed by);
    event Funded(uint256 indexed id, address indexed investor, uint256 amount);
    event WorkStarted();
    event MilestoneSubmitted(
        uint256 indexed phase, bytes32 evidenceHash, string evidenceURI, uint64 reviewEnd
    );
    event Approved(
        uint256 indexed id,
        uint256 indexed phase,
        uint256 amount,
        uint256 phaseApprovedTotal,
        bool thresholdMet
    );
    event Rejected(uint256 indexed id, uint256 indexed phase, uint8 reason, uint256 refund);
    event PhaseFinalized(uint256 indexed phase, bool passed);
    event Settled(uint256 indexed id, uint256 indexed phase, uint256 amount, uint256 rightsVestedDelta);
    event Exited(
        uint256 indexed id, address indexed investor, uint256 refund, uint256 fee, bool protectedExit
    );
    event FeesClaimed(address indexed founder, uint256 amount);
    event ProjectEnded(End how);

    error InvalidConfig();
    error NotFounder();
    error NotInvestor();
    error FounderCannotInvest();
    error WrongState();
    error InvalidOffer();
    error OfferExpired();
    error RightsExceeded();
    error WrongAmount();
    error NothingToRefund();
    error NotRefundable();
    error AlreadyDecided();
    error NotPayable();
    error TransferFailed();
    error TooEarly();
    error TooLate();

    // ───────────────────────── construction ─────────────────────────
    constructor(Config memory c) {
        uint256 n = c.minApprovals.length;
        if (
            c.founder == address(0) || n == 0 || n > MAX_PHASES || c.submitDeadlines.length != n
                || c.reviewWindow == 0 || c.fundingDeadline <= block.timestamp
                || c.submitDeadlines[0] <= c.fundingDeadline
        ) revert InvalidConfig();
        for (uint256 i; i < n; ++i) {
            if (c.minApprovals[i] == 0) revert InvalidConfig();
            if (i > 0 && c.submitDeadlines[i] < c.submitDeadlines[i - 1] + 2 * uint256(c.reviewWindow)) {
                revert InvalidConfig();
            }
        }
        name = c.name;
        metadataURI = c.metadataURI;
        founder = c.founder;
        fundingDeadline = c.fundingDeadline;
        reviewWindow = c.reviewWindow;
        phaseCount = n;
        _minApprovals = c.minApprovals;
        _submitDeadlines = c.submitDeadlines;
    }

    modifier onlyFounder() {
        if (msg.sender != founder) revert NotFounder();
        _;
    }

    // ───────────────────────── offers & funding ─────────────────────────
    /// @notice Investor proposes exact per-phase tranches and the project rights they want reserved.
    function propose(uint256[] calldata amounts, uint256 rights, uint64 expiry)
        external
        returns (uint256 id)
    {
        if (msg.sender == founder) revert FounderCannotInvest();
        if (!fundingOpen()) revert WrongState();
        if (
            amounts.length != phaseCount || rights == 0 || rights > RIGHTS_TOTAL || expiry <= block.timestamp
                || expiry > fundingDeadline
        ) {
            revert InvalidOffer();
        }
        uint256[] memory cum = new uint256[](phaseCount + 1);
        for (uint256 i; i < phaseCount; ++i) {
            if (amounts[i] == 0) revert InvalidOffer();
            cum[i + 1] = cum[i] + amounts[i];
        }
        id = _positions.length;
        _positions.push(
            Position({
                investor: msg.sender,
                status: OfferStatus.Proposed,
                exited: false,
                approvedCount: 0,
                expiry: expiry,
                rights: rights,
                rightsVested: 0,
                total: cum[phaseCount],
                paid: 0,
                cum: cum
            })
        );
        emit OfferProposed(id, msg.sender, cum[phaseCount], rights, expiry);
    }

    /// @notice Founder accepts the exact terms; reserves rights so later offers cannot dilute them.
    function accept(uint256 id) external onlyFounder {
        Position storage p = _pos(id);
        if (p.status != OfferStatus.Proposed || !fundingOpen()) revert WrongState();
        if (block.timestamp > p.expiry) revert OfferExpired();
        if (rightsReserved + rightsVested + p.rights > RIGHTS_TOTAL) revert RightsExceeded();
        rightsReserved += p.rights;
        p.status = OfferStatus.Accepted;
        emit OfferAccepted(id, p.investor, p.rights);
    }

    /// @notice Investor or founder withdraws an unfunded offer; anyone may close it after expiry.
    function closeOffer(uint256 id) external {
        Position storage p = _pos(id);
        bool open = p.status == OfferStatus.Proposed || p.status == OfferStatus.Accepted;
        if (!open) revert WrongState();
        if (msg.sender != p.investor && msg.sender != founder && block.timestamp <= p.expiry) {
            revert NotInvestor();
        }
        if (p.status == OfferStatus.Accepted) rightsReserved -= p.rights;
        p.status = OfferStatus.Closed;
        emit OfferClosed(id, msg.sender);
    }

    /// @notice Investor deposits exactly the accepted total in native MON.
    function fund(uint256 id) external payable nonReentrant {
        Position storage p = _pos(id);
        if (msg.sender != p.investor) revert NotInvestor();
        if (p.status != OfferStatus.Accepted || !fundingOpen()) revert WrongState();
        if (block.timestamp > p.expiry) revert OfferExpired();
        if (msg.value != p.total) revert WrongAmount();
        p.status = OfferStatus.Funded;
        totalDeposited += msg.value;
        emit Funded(id, msg.sender, msg.value);
    }

    /// @notice Founder closes funding early once the funded amount is enough to start.
    function startWork() external onlyFounder {
        if (!fundingOpen() || totalDeposited == 0) revert WrongState();
        workStarted = true;
        emit WorkStarted();
    }

    // ───────────────────────── milestones ─────────────────────────
    function submitMilestone(string calldata evidenceURI, bytes32 evidenceHash) external onlyFounder {
        if (ended != End.None || reviewing || !workOpen() || totalDeposited == 0) revert WrongState();
        if (block.timestamp > _submitDeadlines[phase]) revert TooLate();
        reviewing = true;
        reviewEnd = uint64(block.timestamp) + reviewWindow;
        emit MilestoneSubmitted(phase, evidenceHash, evidenceURI, reviewEnd);
    }

    /// @notice Approve only your own tranche of the current phase. Silence is never approval.
    function approve(uint256 id) external {
        Position storage p = _openForDecision(id);
        uint256 amount = p.cum[phase + 1] - p.cum[phase];
        p.approvedCount++;
        approved[id][phase] = true;
        uint256 sum = phaseApproved[phase] + amount;
        phaseApproved[phase] = sum;
        bool met = sum >= _minApprovals[phase];
        if (met && !thresholdReached[phase]) thresholdReached[phase] = true;
        emit Approved(id, phase, amount, sum, thresholdReached[phase]);
    }

    /// @notice Reject the current phase and leave: your uncommitted funds return with zero fee.
    /// @param reason 0 incomplete delivery, 1 changed goals, 2 other (informational).
    function reject(uint256 id, uint8 reason) external nonReentrant {
        Position storage p = _openForDecision(id);
        uint256 refund = _exit(id, p, 0, true);
        emit Rejected(id, phase, reason, refund);
    }

    /// @notice Anyone closes a review after its deadline: passes if the threshold was reached.
    function finalizePhase() external {
        if (!reviewing) revert WrongState();
        if (block.timestamp < reviewEnd) revert TooEarly();
        reviewing = false;
        uint256 done = phase;
        bool passed = thresholdReached[done];
        emit PhaseFinalized(done, passed);
        if (passed) {
            phase = done + 1;
            if (phase == phaseCount) _end(End.Completed);
        } else {
            _end(End.Failed);
        }
    }

    /// @notice Anyone ends the project if the founder missed the current submission deadline.
    function markDeliveryMissed() external {
        if (ended != End.None || reviewing || !workOpen()) revert WrongState();
        if (block.timestamp <= _submitDeadlines[phase]) revert TooEarly();
        _end(End.Failed);
    }

    /// @notice Founder stops the project (e.g. funding shortfall). Payable approvals stay claimable.
    function stopProject() external onlyFounder {
        if (ended != End.None || reviewing) revert WrongState();
        _end(End.Cancelled);
    }

    // ───────────────────────── payouts, refunds, fees ─────────────────────────
    /// @notice Permissionless: pay one approved tranche to the founder and vest its rights atomically.
    function settle(uint256 id, uint256 ph) external nonReentrant {
        Position storage p = _pos(id);
        if (ph >= phaseCount || !approved[id][ph] || !thresholdReached[ph] || settled[id][ph]) {
            revert NotPayable();
        }
        settled[id][ph] = true;
        uint256 amount = p.cum[ph + 1] - p.cum[ph];
        p.paid += amount;
        totalPaid += amount;
        uint256 vestedNow = Math.mulDiv(p.rights, p.paid, p.total);
        uint256 delta = vestedNow - p.rightsVested;
        if (delta > 0) {
            p.rightsVested = vestedNow;
            rightsOf[p.investor] += delta;
            rightsVested += delta;
            rightsReserved -= delta;
        }
        emit Settled(id, ph, amount, delta);
        (bool ok,) = founder.call{value: amount}("");
        if (!ok) revert TransferFailed(); // reverts payout, accounting and rights together
    }

    /// @notice Leave with your uncommitted funds. Fee-free when the reason is protected by contract
    ///         state (project ended, or a phase passed without your approval); otherwise the dynamic
    ///         voluntary-exit fee (D45) applies. Not available while a review is open: use reject().
    function exit(uint256 id) external nonReentrant {
        Position storage p = _pos(id);
        if (msg.sender != p.investor) revert NotInvestor();
        if (reviewing || p.status != OfferStatus.Funded) revert WrongState();
        bool prot = ended != End.None || p.approvedCount < phase;
        uint256 unc = _uncommitted(p);
        uint256 fee = prot ? 0 : Math.mulDiv(unc, feeBps(phase), BPS);
        _exit(id, p, fee, prot);
    }

    function claimFees() external onlyFounder nonReentrant {
        uint256 amount = feesAccrued - feesClaimed;
        if (amount == 0) revert NothingToRefund();
        feesClaimed += amount;
        emit FeesClaimed(founder, amount);
        (bool ok,) = founder.call{value: amount}("");
        if (!ok) revert TransferFailed();
    }

    // ───────────────────────── views ─────────────────────────
    function state() public view returns (State) {
        End e = ended;
        if (e == End.Completed) return State.Completed;
        if (e == End.Failed) return State.Failed;
        if (e == End.Cancelled) return State.Cancelled;
        if (reviewing) return State.Review;
        return workOpen() ? State.Active : State.Funding;
    }

    function fundingOpen() public view returns (bool) {
        return ended == End.None && !workStarted && block.timestamp <= fundingDeadline;
    }

    function workOpen() public view returns (bool) {
        return workStarted || block.timestamp > fundingDeadline;
    }

    function offerCount() external view returns (uint256) {
        return _positions.length;
    }

    function offer(uint256 id)
        external
        view
        returns (
            address investor,
            OfferStatus status,
            bool exited,
            uint8 approvedCount,
            uint64 expiry,
            uint256 rights,
            uint256 vested,
            uint256 total,
            uint256 paid
        )
    {
        Position storage p = _pos(id);
        return (
            p.investor,
            p.status,
            p.exited,
            p.approvedCount,
            p.expiry,
            p.rights,
            p.rightsVested,
            p.total,
            p.paid
        );
    }

    function trancheOf(uint256 id, uint256 ph) external view returns (uint256) {
        Position storage p = _pos(id);
        return p.cum[ph + 1] - p.cum[ph];
    }

    function phaseInfo(uint256 ph)
        external
        view
        returns (uint256 minApproval, uint64 submitDeadline, uint256 approvedTotal, bool met)
    {
        return (_minApprovals[ph], _submitDeadlines[ph], phaseApproved[ph], thresholdReached[ph]);
    }

    function uncommittedOf(uint256 id) external view returns (uint256) {
        Position storage p = _pos(id);
        return p.exited || p.status != OfferStatus.Funded ? 0 : _uncommitted(p);
    }

    /// @notice Preview of exit(): (uncommitted principal, fee, refund, fee-free?).
    function exitQuote(uint256 id)
        external
        view
        returns (uint256 unc, uint256 fee, uint256 refund, bool prot)
    {
        Position storage p = _pos(id);
        if (p.exited || p.status != OfferStatus.Funded) return (0, 0, 0, false);
        unc = _uncommitted(p);
        prot = reviewing || ended != End.None || p.approvedCount < phase; // reject() is fee-free too
        fee = prot ? 0 : Math.mulDiv(unc, feeBps(phase), BPS);
        refund = unc - fee;
    }

    /// @notice Voluntary exit fee in bps for a zero-based phase index: 500 → 100 linearly (D45).
    function feeBps(uint256 phaseIndex) public view returns (uint256) {
        if (phaseCount == 1) return EXIT_FEE_FIRST_BPS;
        uint256 idx = phaseIndex >= phaseCount ? phaseCount - 1 : phaseIndex;
        return EXIT_FEE_FIRST_BPS - ((EXIT_FEE_FIRST_BPS - EXIT_FEE_LAST_BPS) * idx) / (phaseCount - 1);
    }

    /// @notice Project units not allocated to any accepted agreement (retained by the founder).
    function founderUnallocated() external view returns (uint256) {
        return RIGHTS_TOTAL - rightsReserved - rightsVested;
    }

    // ───────────────────────── internals ─────────────────────────
    function _pos(uint256 id) private view returns (Position storage) {
        if (id >= _positions.length) revert InvalidOffer();
        return _positions[id];
    }

    function _openForDecision(uint256 id) private view returns (Position storage p) {
        p = _pos(id);
        if (msg.sender != p.investor) revert NotInvestor();
        if (p.status != OfferStatus.Funded || p.exited) revert WrongState();
        if (!reviewing) revert WrongState();
        if (block.timestamp >= reviewEnd) revert TooLate();
        if (p.approvedCount != phase) revert AlreadyDecided();
    }

    /// committed phases = phases already finalized with this investor's approval.
    function _uncommitted(Position storage p) private view returns (uint256) {
        uint256 committed = p.approvedCount < phase ? p.approvedCount : phase;
        return p.total - p.cum[committed];
    }

    function _exit(uint256 id, Position storage p, uint256 fee, bool prot) private returns (uint256 refund) {
        uint256 committed = p.approvedCount < phase ? p.approvedCount : phase;
        uint256 unc = p.total - p.cum[committed];
        if (p.status != OfferStatus.Funded || p.exited || unc == 0) revert NothingToRefund();
        p.exited = true;
        // release only the unearned part of the reservation; committed tranches keep their rights
        rightsReserved -= p.rights - Math.mulDiv(p.rights, p.cum[committed], p.total);
        refund = unc - fee;
        totalRefunded += refund;
        feesAccrued += fee;
        emit Exited(id, p.investor, refund, fee, prot);
        (bool ok,) = p.investor.call{value: refund}("");
        if (!ok) revert TransferFailed();
    }

    function _end(End how) private {
        ended = how;
        emit ProjectEnded(how);
    }
}
