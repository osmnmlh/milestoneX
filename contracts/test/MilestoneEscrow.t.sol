// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {MockUSD} from "../src/MockUSD.sol";
import {MilestoneEscrow} from "../src/MilestoneEscrow.sol";
import {ProjectRights} from "../src/ProjectRights.sol";
import {ProjectFactory} from "../src/ProjectFactory.sol";

/// Token whose transfers to `blocked` revert — used to prove payout failure rolls back rights.
contract BlockingToken is ERC20 {
    address public blocked;

    constructor() ERC20("Block", "BLK") {}

    function mint(address to, uint256 a) external {
        _mint(to, a);
    }

    function setBlocked(address b) external {
        blocked = b;
    }

    function _update(address from, address to, uint256 v) internal override {
        require(to != blocked || blocked == address(0), "blocked");
        super._update(from, to, v);
    }
}

contract MilestoneEscrowTest is Test {
    MockUSD usd;
    ProjectFactory factory;
    MilestoneEscrow esc;
    ProjectRights rights;

    address founder = makeAddr("founder");
    address alice = makeAddr("alice"); // 60
    address bob = makeAddr("bob"); // 40
    uint64 constant WINDOW = 60;
    uint256 constant POOL = 2_000e18;

    function setUp() public {
        vm.warp(1_000_000);
        usd = new MockUSD();
        factory = new ProjectFactory();
        esc = _create(IERC20(address(usd)), MilestoneEscrow.ApprovalMode.Majority);
        rights = esc.rights();
        _fund(esc, alice, 60e6);
        _fund(esc, bob, 40e6);
    }

    // ───────────── helpers ─────────────

    function _config(IERC20 asset, MilestoneEscrow.ApprovalMode mode)
        internal
        view
        returns (MilestoneEscrow.Config memory c)
    {
        uint256[] memory amts = new uint256[](3);
        amts[0] = 30e6;
        amts[1] = 40e6;
        amts[2] = 30e6;
        uint64[] memory dl = new uint64[](3);
        dl[0] = uint64(block.timestamp + 2 days);
        dl[1] = uint64(block.timestamp + 4 days);
        dl[2] = uint64(block.timestamp + 6 days);
        c = MilestoneEscrow.Config({
            name: "Demo",
            metadataURI: "ipfs://demo",
            founder: founder,
            asset: asset,
            target: 100e6,
            fundingDeadline: uint64(block.timestamp + 1 days),
            reviewWindow: WINDOW,
            mode: mode,
            investorPool: POOL,
            founderPool: 8_000e18,
            amounts: amts,
            submitDeadlines: dl
        });
    }

    function _create(IERC20 asset, MilestoneEscrow.ApprovalMode mode) internal returns (MilestoneEscrow) {
        MilestoneEscrow.Config memory c = _config(asset, mode);
        vm.prank(founder);
        return MilestoneEscrow(factory.createProject(c));
    }

    function _fund(MilestoneEscrow e, address who, uint256 amt) internal {
        deal(address(e.asset()), who, IERC20(address(e.asset())).balanceOf(who) + amt);
        vm.startPrank(who);
        e.asset().approve(address(e), amt);
        e.fund(amt);
        vm.stopPrank();
    }

    function _submit(MilestoneEscrow e) internal {
        vm.prank(founder);
        e.submitMilestone(keccak256("proof"), "https://github.com/x/commit/1");
    }

    function _vote(MilestoneEscrow e, address who, bool yes) internal {
        vm.prank(who);
        e.vote(yes);
    }

    function _approveCurrent(MilestoneEscrow e) internal {
        _submit(e);
        _vote(e, alice, true);
        e.finalizeMilestone();
    }

    // ───────────── funding ─────────────

    function test_FundingClosesAtDeadline() public {
        MilestoneEscrow e = _create(usd, MilestoneEscrow.ApprovalMode.Majority);
        uint256 end = e.fundingDeadline();
        vm.warp(end - 1);
        _fund(e, alice, 1e6);
        vm.expectRevert(MilestoneEscrow.NotExpired.selector);
        e.cancelExpired();
        vm.warp(end);
        vm.prank(bob);
        vm.expectRevert(MilestoneEscrow.FundingClosed.selector);
        e.fund(1);
        e.cancelExpired();
        assertEq(e.refundableOf(alice), 1e6);
    }

    function test_SubmitAtDeadline() public {
        vm.warp(esc.getMilestone(0).submitDeadline);
        vm.expectRevert(MilestoneEscrow.NotExpired.selector);
        esc.cancelExpired();
        _submit(esc);
        assertEq(uint8(esc.state()), uint8(MilestoneEscrow.State.Review));
    }

    function test_SubmitAfterDeadline() public {
        vm.warp(uint256(esc.getMilestone(0).submitDeadline) + 1);
        vm.prank(founder);
        vm.expectRevert(MilestoneEscrow.DeadlinePassed.selector);
        esc.submitMilestone(keccak256("proof"), "ipfs://proof");
        esc.cancelExpired();
        assertEq(esc.refundableOf(alice), 60e6);
    }

    function test_VotingClosesAtReviewEnd() public {
        _submit(esc);
        uint256 end = esc.getMilestone(0).reviewEnd;
        vm.warp(end - 1);
        _vote(esc, bob, true);
        vm.warp(end);
        vm.prank(alice);
        vm.expectRevert(MilestoneEscrow.VotingClosed.selector);
        esc.vote(true);
        esc.finalizeMilestone();
        assertEq(uint8(esc.state()), uint8(MilestoneEscrow.State.Cancelled));
    }

    function test_InvalidPermitUsesExistingAllowance() public {
        MilestoneEscrow e = _create(usd, MilestoneEscrow.ApprovalMode.Majority);
        deal(address(usd), alice, 1e6);
        vm.startPrank(alice);
        usd.approve(address(e), 1e6);
        assertEq(e.fundWithPermit(1e6, block.timestamp + 60, 0, 0, 0), 1e6);
        vm.stopPrank();
        assertEq(usd.nonces(alice), 0);
        assertEq(usd.allowance(alice, address(e)), 0);
        assertEq(usd.balanceOf(address(e)), 1e6);
    }

    function test_ExactTargetActivates() public view {
        assertEq(uint8(esc.state()), uint8(MilestoneEscrow.State.Active));
        assertEq(esc.totalFunded(), 100e6);
        assertEq(esc.backerCount(), 2);
    }

    function test_OversubscriptionTakesOnlyRemaining() public {
        MilestoneEscrow e = _create(IERC20(address(usd)), MilestoneEscrow.ApprovalMode.Majority);
        _fund(e, alice, 70e6);
        deal(address(usd), bob, 50e6);
        vm.startPrank(bob);
        usd.approve(address(e), 50e6);
        uint256 accepted = e.fund(50e6);
        vm.stopPrank();
        assertEq(accepted, 30e6);
        assertEq(usd.balanceOf(bob), 20e6); // excess never left the wallet
        assertEq(e.totalFunded(), 100e6);
    }

    function test_FundingGuards() public {
        MilestoneEscrow e = _create(IERC20(address(usd)), MilestoneEscrow.ApprovalMode.Majority);
        vm.prank(alice);
        vm.expectRevert(MilestoneEscrow.ZeroAmount.selector);
        e.fund(0);

        vm.prank(founder);
        vm.expectRevert(MilestoneEscrow.FounderCannotFund.selector);
        e.fund(1);

        vm.warp(block.timestamp + 1 days);
        vm.prank(alice);
        vm.expectRevert(MilestoneEscrow.FundingClosed.selector);
        e.fund(1);
    }

    function test_NoDepositAfterActive() public {
        deal(address(usd), makeAddr("carol"), 1e6);
        vm.prank(makeAddr("carol"));
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        esc.fund(1e6);
    }

    function test_FundWithPermit_OneTx() public {
        MilestoneEscrow e = _create(IERC20(address(usd)), MilestoneEscrow.ApprovalMode.Majority);
        (address carol, uint256 pk) = makeAddrAndKey("carol");
        deal(address(usd), carol, 10e6);
        uint256 deadline = block.timestamp + 1 hours;
        bytes32 structHash = keccak256(
            abi.encode(
                keccak256(
                    "Permit(address owner,address spender,uint256 value,uint256 nonce,uint256 deadline)"
                ),
                carol,
                address(e),
                10e6,
                usd.nonces(carol),
                deadline
            )
        );
        bytes32 digest = keccak256(abi.encodePacked("\x19\x01", usd.DOMAIN_SEPARATOR(), structHash));
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, digest);
        vm.prank(carol);
        e.fundWithPermit(10e6, deadline, v, r, s);
        assertEq(e.contributionOf(carol), 10e6);
    }

    function test_FundingFailure_FullRefund_ZeroRights() public {
        MilestoneEscrow e = _create(IERC20(address(usd)), MilestoneEscrow.ApprovalMode.Majority);
        _fund(e, alice, 25e6);
        vm.expectRevert(MilestoneEscrow.NotExpired.selector);
        e.cancelExpired();
        vm.warp(block.timestamp + 1 days);
        e.cancelExpired();
        uint256 before = usd.balanceOf(alice);
        vm.prank(alice);
        e.claimRefund();
        assertEq(usd.balanceOf(alice) - before, 25e6);
        assertEq(e.rights().balanceOf(alice), 0);
    }

    // ───────────── spec illustration ─────────────

    /// target 100, phases 30/40/30, P=2,000, A=60, B=40.
    /// After milestone 1: rights A=360, B=240. Reject milestone 2: refunds A=42, B=28.
    function test_SpecIllustration() public {
        _approveCurrent(esc);
        assertEq(usd.balanceOf(founder), 30e6);
        assertEq(rights.balanceOf(alice), 360e18);
        assertEq(rights.balanceOf(bob), 240e18);
        assertEq(rights.balanceOf(founder), 2_400e18); // 8,000 * 30%

        _submit(esc);
        _vote(esc, alice, false); // 60% no
        esc.finalizeMilestone();
        assertEq(uint8(esc.state()), uint8(MilestoneEscrow.State.Cancelled));

        vm.prank(alice);
        esc.claimRefund();
        vm.prank(bob);
        esc.claimRefund();
        assertEq(usd.balanceOf(alice), 42e6);
        assertEq(usd.balanceOf(bob), 28e6);
        assertEq(rights.balanceOf(alice), 360e18); // earned rights survive cancellation
        assertEq(usd.balanceOf(address(esc)), 0);

        vm.prank(alice);
        vm.expectRevert(MilestoneEscrow.NothingToRefund.selector);
        esc.claimRefund();
    }

    function test_AllMilestones_Complete_NoRefund() public {
        for (uint256 i; i < 3; ++i) {
            _approveCurrent(esc);
        }
        assertEq(uint8(esc.state()), uint8(MilestoneEscrow.State.Completed));
        assertEq(usd.balanceOf(founder), 100e6);
        assertEq(rights.balanceOf(alice), 1_200e18);
        assertEq(rights.balanceOf(bob), 800e18);
        assertEq(esc.refundableOf(alice), 0);
        assertEq(esc.refundableOf(bob), 0);
        vm.prank(alice);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        esc.claimRefund();
    }

    // ───────────── access & phases ─────────────

    function test_OnlyFounderSubmits() public {
        vm.prank(alice);
        vm.expectRevert(MilestoneEscrow.NotFounder.selector);
        esc.submitMilestone(bytes32(0), "");
    }

    function test_OnlyEscrowCheckpoints() public {
        vm.expectRevert(ProjectRights.OnlyEscrow.selector);
        rights.checkpointReleased(1);
    }

    function test_RightsNonTransferable() public {
        vm.expectRevert(ProjectRights.NonTransferable.selector);
        rights.transfer(bob, 1);
    }

    function test_VoteGuards() public {
        vm.prank(alice);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        esc.vote(true); // not in review

        _submit(esc);
        vm.prank(makeAddr("stranger"));
        vm.expectRevert(MilestoneEscrow.NotBacker.selector);
        esc.vote(true);

        _vote(esc, bob, true);
        vm.prank(bob);
        vm.expectRevert(MilestoneEscrow.AlreadyVoted.selector);
        esc.vote(true);

        vm.warp(block.timestamp + WINDOW);
        vm.prank(alice);
        vm.expectRevert(MilestoneEscrow.VotingClosed.selector);
        esc.vote(true);
    }

    function test_NoDoubleRelease() public {
        _approveCurrent(esc);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        esc.finalizeMilestone();
        assertEq(usd.balanceOf(founder), 30e6);
    }

    function test_CannotFinalizeEarlyWithoutMajority() public {
        _submit(esc);
        _vote(esc, bob, true); // 40% only
        vm.expectRevert(MilestoneEscrow.VotingOpen.selector);
        esc.finalizeMilestone();
    }

    // ───────────── approval modes ─────────────

    function test_Majority_NoQuorumAtTimeout_Cancels() public {
        _submit(esc);
        _vote(esc, bob, true); // 40% yes, no majority
        vm.warp(block.timestamp + WINDOW);
        esc.finalizeMilestone();
        assertEq(uint8(esc.state()), uint8(MilestoneEscrow.State.Cancelled));
    }

    function test_Optimistic_SilenceReleases() public {
        MilestoneEscrow e = _create(IERC20(address(usd)), MilestoneEscrow.ApprovalMode.Optimistic);
        _fund(e, alice, 60e6);
        _fund(e, bob, 40e6);
        _submit(e);
        vm.warp(block.timestamp + WINDOW);
        e.finalizeMilestone();
        assertEq(uint8(e.state()), uint8(MilestoneEscrow.State.Active));
        assertEq(e.totalReleased(), 30e6);
    }

    function test_Optimistic_MinorityObjectionCancels() public {
        MilestoneEscrow e = _create(IERC20(address(usd)), MilestoneEscrow.ApprovalMode.Optimistic);
        _fund(e, alice, 60e6);
        _fund(e, bob, 40e6);
        _submit(e);
        _vote(e, bob, false); // 40% no, nobody else votes => no > yes at timeout
        vm.warp(block.timestamp + WINDOW);
        e.finalizeMilestone();
        assertEq(uint8(e.state()), uint8(MilestoneEscrow.State.Cancelled));
    }

    function test_YesMajorityWinsEvenAfterTimeout() public {
        _submit(esc);
        _vote(esc, alice, true);
        vm.warp(block.timestamp + 10 days); // way past window and next deadline
        esc.finalizeMilestone();
        assertEq(esc.totalReleased(), 30e6);
    }

    // ───────────── deadlines ─────────────

    function test_MissedSubmitDeadline_Cancels() public {
        vm.expectRevert(MilestoneEscrow.NotExpired.selector);
        esc.cancelExpired();
        vm.warp(block.timestamp + 2 days + 1);
        vm.prank(founder);
        vm.expectRevert(MilestoneEscrow.DeadlinePassed.selector);
        esc.submitMilestone(bytes32(0), "");
        esc.cancelExpired();
        vm.prank(bob);
        esc.claimRefund();
        assertEq(usd.balanceOf(bob), 40e6);
    }

    // ───────────── atomicity ─────────────

    function test_PayoutFailureRollsBackRights() public {
        BlockingToken bt = new BlockingToken();
        MilestoneEscrow e = _create(IERC20(address(bt)), MilestoneEscrow.ApprovalMode.Majority);
        _fund(e, alice, 60e6);
        _fund(e, bob, 40e6);
        _submit(e);
        _vote(e, alice, true);
        bt.setBlocked(founder);
        vm.expectRevert(bytes("blocked"));
        e.finalizeMilestone();
        assertEq(e.rights().releasedCheckpoint(), 0);
        assertEq(e.totalReleased(), 0);
        assertEq(uint8(e.state()), uint8(MilestoneEscrow.State.Review));
    }

    // ───────────── isolation ─────────────

    function test_IndependentCampaigns() public {
        MilestoneEscrow e2 = _create(IERC20(address(usd)), MilestoneEscrow.ApprovalMode.Majority);
        assertTrue(address(e2) != address(esc));
        assertTrue(address(e2.rights()) != address(rights));
        _fund(e2, alice, 10e6);
        assertEq(e2.totalFunded(), 10e6);
        assertEq(esc.totalFunded(), 100e6);
        assertEq(factory.projectCount(), 2);
    }

    // ───────────── fuzz invariants ─────────────

    function testFuzz_ThreeBackerRefunds(uint256 a, uint256 b, uint8 released) public {
        MilestoneEscrow e = _create(usd, MilestoneEscrow.ApprovalMode.Majority);
        address[3] memory backers = [alice, bob, makeAddr("carol")];
        a = bound(a, 1, 100e6 - 2);
        b = bound(b, 1, 100e6 - a - 1);
        _fund(e, alice, a);
        _fund(e, bob, b);
        _fund(e, backers[2], 100e6 - a - b);
        uint256 n = bound(released, 0, 2);
        for (uint256 i; i <= n; ++i) {
            _submit(e);
            for (uint256 j; j < backers.length; ++j) {
                _vote(e, backers[j], i < n);
            }
            e.finalizeMilestone();
        }
        uint256 paid = usd.balanceOf(founder);
        assertEq(paid, e.totalReleased());
        uint256 refunds;
        for (uint256 i; i < backers.length; ++i) {
            address who = backers[i];
            uint256 due = e.contributionOf(who) * (100e6 - paid) / 100e6;
            assertEq(e.refundableOf(who), due);
            if (due == 0) continue;
            vm.prank(who);
            e.claimRefund();
            refunds += usd.balanceOf(who);
            assertEq(e.totalRefunded(), refunds);
            assertLe(refunds + paid, e.totalFunded());
            assertEq(e.refundableOf(who), 0);
        }
        assertEq(refunds + paid + usd.balanceOf(address(e)), 100e6);
        assertLe(usd.balanceOf(address(e)), 2);
    }

    function testFuzz_AccountingInvariants(uint256 a, uint8 released, bool cancel) public {
        a = bound(a, 1, 99e6);
        MilestoneEscrow e = _create(IERC20(address(usd)), MilestoneEscrow.ApprovalMode.Majority);
        _fund(e, alice, a);
        _fund(e, bob, 100e6 - a);
        uint256 n = bound(released, 0, 3);
        for (uint256 i; i < n; ++i) {
            _submit(e);
            _vote(e, alice, true);
            _vote(e, bob, true);
            e.finalizeMilestone();
        }
        ProjectRights rr = e.rights();
        assertLe(rr.investorRights(alice) + rr.investorRights(bob), POOL);
        assertLe(e.totalReleased(), e.target());

        if (cancel && n < 3) {
            _submit(e);
            _vote(e, alice, false);
            _vote(e, bob, false);
            e.finalizeMilestone();
            uint256 liabilities = e.refundableOf(alice) + e.refundableOf(bob);
            assertLe(e.totalReleased() + liabilities, e.totalFunded());
            assertLe(e.totalFunded() - e.totalReleased() - liabilities, 2); // dust <= 1 unit per backer
            if (e.refundableOf(alice) > 0) {
                vm.prank(alice);
                e.claimRefund();
            }
            if (e.refundableOf(bob) > 0) {
                vm.prank(bob);
                e.claimRefund();
            }
            assertLe(usd.balanceOf(address(e)), 2);
        }
    }
}
