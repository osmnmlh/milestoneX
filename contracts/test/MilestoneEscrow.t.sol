// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MilestoneEscrow} from "../src/MilestoneEscrow.sol";
import {ProjectFactory} from "../src/ProjectFactory.sol";

/// Founder that cannot receive MON — proves a failed payout reverts accounting and rights together.
contract RejectingFounder {
    receive() external payable {
        revert("no");
    }
}

/// v1 tests: native MON, per-investor approvals, minimum approval budget, rights vesting, D45 exits.
contract MilestoneEscrowTest is Test {
    MilestoneEscrow e;
    address F = makeAddr("founder");
    address A = makeAddr("investorA");
    address B = makeAddr("investorB");
    address C = makeAddr("investorC");
    uint64 t0;
    uint64 constant REVIEW = 120;

    function setUp() public {
        vm.warp(1_000_000);
        t0 = uint64(block.timestamp);
        e = _deploy(F, _arr(30 ether, 30 ether, 30 ether));
    }

    // ───────── helpers ─────────
    function _arr(uint256 a, uint256 b, uint256 c) internal pure returns (uint256[] memory r) {
        r = new uint256[](3);
        r[0] = a;
        r[1] = b;
        r[2] = c;
    }

    function _cfg(address founder, uint256[] memory mins)
        internal
        view
        returns (MilestoneEscrow.Config memory c)
    {
        uint64[] memory d = new uint64[](3);
        d[0] = t0 + 25 hours;
        d[1] = t0 + 27 hours;
        d[2] = t0 + 29 hours;
        c = MilestoneEscrow.Config({
            name: "Test",
            metadataURI: "ipfs://x",
            founder: founder,
            fundingDeadline: t0 + 24 hours,
            reviewWindow: REVIEW,
            minApprovals: mins,
            submitDeadlines: d
        });
    }

    function _deploy(address founder, uint256[] memory mins) internal returns (MilestoneEscrow) {
        return new MilestoneEscrow(_cfg(founder, mins));
    }

    function _offer(MilestoneEscrow m, address inv, uint256[] memory amts, uint256 rights)
        internal
        returns (uint256 id)
    {
        uint256 total = amts[0] + amts[1] + amts[2];
        vm.prank(inv);
        id = m.propose(amts, rights, uint64(block.timestamp + 1 hours));
        vm.prank(m.founder());
        m.accept(id);
        vm.deal(inv, total);
        vm.prank(inv);
        m.fund{value: total}(id);
    }

    function _o(address inv, uint256 a, uint256 b, uint256 c, uint256 rights) internal returns (uint256) {
        return _offer(e, inv, _arr(a, b, c), rights);
    }

    function _start() internal {
        vm.prank(F);
        e.startWork();
    }

    function _submit() internal {
        vm.prank(F);
        e.submitMilestone("https://github.com/x/y/commit/abc", keccak256("c"));
    }

    function _finalize() internal {
        vm.warp(e.reviewEnd());
        e.finalizePhase();
    }

    function _approve(address inv, uint256 id) internal {
        vm.prank(inv);
        e.approve(id);
    }

    /// escrow balance is always funded deposits minus everything already paid out
    function _assertConserved(MilestoneEscrow m) internal view {
        assertEq(address(m).balance, m.totalDeposited() - m.totalPaid() - m.totalRefunded() - m.feesClaimed());
    }

    // ───────── funding, offers, rights ─────────
    function test_overfunding_has_no_cap_and_budgets_are_minimums() public {
        uint256 id = _o(A, 100 ether, 100 ether, 100 ether, 500_000);
        assertEq(e.totalDeposited(), 300 ether); // 30-ether minimums, 300 ether accepted
        (,,,,,,, uint256 total,) = e.offer(id);
        assertEq(total, 300 ether);
        assertEq(uint8(e.state()), uint8(MilestoneEscrow.State.Funding));
    }

    function test_exact_deposit_and_authorization() public {
        vm.prank(A);
        uint256 id = e.propose(_arr(1 ether, 1 ether, 1 ether), 100_000, uint64(block.timestamp + 1 hours));
        vm.deal(A, 10 ether);
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.WrongState.selector); // not accepted yet
        e.fund{value: 3 ether}(id);
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.NotFounder.selector);
        e.accept(id);
        vm.prank(F);
        e.accept(id);
        vm.deal(B, 3 ether);
        vm.prank(B);
        vm.expectRevert(MilestoneEscrow.NotInvestor.selector);
        e.fund{value: 3 ether}(id);
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.WrongAmount.selector);
        e.fund{value: 2 ether}(id);
        vm.prank(A);
        e.fund{value: 3 ether}(id);
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.WrongState.selector); // already funded
        e.fund{value: 3 ether}(id);
    }

    function test_founder_cannot_invest_and_bad_offers_revert() public {
        vm.prank(F);
        vm.expectRevert(MilestoneEscrow.FounderCannotInvest.selector);
        e.propose(_arr(1, 1, 1), 1, uint64(block.timestamp + 1));
        vm.startPrank(A);
        vm.expectRevert(MilestoneEscrow.InvalidOffer.selector);
        e.propose(_arr(1, 0, 1), 1, uint64(block.timestamp + 1)); // zero tranche
        vm.expectRevert(MilestoneEscrow.InvalidOffer.selector);
        e.propose(_arr(1, 1, 1), 0, uint64(block.timestamp + 1)); // zero rights
        vm.expectRevert(MilestoneEscrow.InvalidOffer.selector);
        e.propose(_arr(1, 1, 1), 1_000_001, uint64(block.timestamp + 1)); // > 100%
        vm.expectRevert(MilestoneEscrow.InvalidOffer.selector);
        e.propose(_arr(1, 1, 1), 1, uint64(block.timestamp)); // already expired
        vm.stopPrank();
    }

    function test_expired_offer_cannot_be_accepted_or_funded() public {
        vm.prank(A);
        uint256 id = e.propose(_arr(1 ether, 1 ether, 1 ether), 1000, uint64(block.timestamp + 100));
        vm.warp(block.timestamp + 101);
        vm.prank(F);
        vm.expectRevert(MilestoneEscrow.OfferExpired.selector);
        e.accept(id);

        vm.prank(B);
        uint256 id2 = e.propose(_arr(1 ether, 1 ether, 1 ether), 1000, uint64(block.timestamp + 100));
        vm.prank(F);
        e.accept(id2);
        vm.warp(block.timestamp + 101);
        vm.deal(B, 3 ether);
        vm.prank(B);
        vm.expectRevert(MilestoneEscrow.OfferExpired.selector);
        e.fund{value: 3 ether}(id2);
        // anyone can close it after expiry, releasing the reservation
        assertEq(e.rightsReserved(), 1000);
        vm.prank(C);
        e.closeOffer(id2);
        assertEq(e.rightsReserved(), 0);
    }

    function test_rights_reservations_cannot_exceed_100_percent_or_dilute() public {
        _o(A, 1 ether, 1 ether, 1 ether, 600_000);
        vm.prank(B);
        uint256 id = e.propose(_arr(1 ether, 1 ether, 1 ether), 400_001, uint64(block.timestamp + 1 hours));
        vm.prank(F);
        vm.expectRevert(MilestoneEscrow.RightsExceeded.selector);
        e.accept(id);
        // exactly 100% in total is fine; A's agreed 60% is untouched
        vm.prank(B);
        uint256 id2 = e.propose(_arr(1 ether, 1 ether, 1 ether), 400_000, uint64(block.timestamp + 1 hours));
        vm.prank(F);
        e.accept(id2);
        assertEq(e.founderUnallocated(), 0);
        (,,,,, uint256 rightsA,,,) = e.offer(0);
        assertEq(rightsA, 600_000);
    }

    function test_funding_closes_after_deadline_or_startWork() public {
        vm.prank(A);
        uint256 id = e.propose(_arr(1 ether, 1 ether, 1 ether), 1000, uint64(t0 + 23 hours));
        vm.prank(F);
        e.accept(id);
        vm.warp(t0 + 24 hours + 1);
        vm.deal(A, 3 ether);
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        e.fund{value: 3 ether}(id);
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        e.propose(_arr(1, 1, 1), 1, uint64(t0 + 23 hours));
    }

    function test_startWork_needs_funds_and_founder() public {
        vm.prank(F);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        e.startWork();
        _o(A, 10 ether, 10 ether, 10 ether, 1000);
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.NotFounder.selector);
        e.startWork();
        _start();
        assertEq(uint8(e.state()), uint8(MilestoneEscrow.State.Active));
    }

    // ───────── per-investor approvals, threshold, no whale control ─────────
    function test_no_whale_control_and_threshold_gates_payout() public {
        MilestoneEscrow m = _deploy(F, _arr(50 ether, 50 ether, 50 ether));
        uint256 whale = _offer(m, A, _arr(90 ether, 90 ether, 90 ether), 700_000);
        uint256 small = _offer(m, B, _arr(10 ether, 10 ether, 10 ether), 100_000);
        vm.prank(F);
        m.startWork();
        vm.prank(F);
        m.submitMilestone("u", bytes32(0));

        vm.prank(B);
        m.approve(small); // 10 < 50: nothing payable
        vm.expectRevert(MilestoneEscrow.NotPayable.selector);
        m.settle(small, 0);
        assertFalse(m.thresholdReached(0));

        vm.prank(A);
        m.approve(whale); // 100 >= 50: both approved tranches become payable
        assertTrue(m.thresholdReached(0));
        uint256 before = F.balance;
        m.settle(small, 0);
        m.settle(whale, 0);
        assertEq(F.balance - before, 100 ether);
        // approving never touched another investor's other tranches; phase 0 commits on finalize
        vm.warp(m.reviewEnd());
        m.finalizePhase();
        assertEq(m.uncommittedOf(small), 20 ether);
        _assertConserved(m);
    }

    function test_below_threshold_fails_phase_and_everyone_refunds_fee_free() public {
        MilestoneEscrow m = _deploy(F, _arr(100 ether, 30 ether, 30 ether));
        uint256 a = _offer(m, A, _arr(40 ether, 40 ether, 40 ether), 300_000);
        uint256 b = _offer(m, B, _arr(20 ether, 20 ether, 20 ether), 200_000);
        vm.prank(F);
        m.startWork();
        vm.prank(F);
        m.submitMilestone("u", bytes32(0));
        vm.prank(A);
        m.approve(a);
        vm.prank(B);
        m.approve(b); // 60 < 100
        vm.warp(m.reviewEnd());
        m.finalizePhase();
        assertEq(uint8(m.state()), uint8(MilestoneEscrow.State.Failed));
        vm.expectRevert(MilestoneEscrow.NotPayable.selector);
        m.settle(a, 0); // approvals are void
        vm.prank(A);
        m.exit(a);
        vm.prank(B);
        m.exit(b);
        assertEq(A.balance, 120 ether); // full principal, no fee
        assertEq(B.balance, 60 ether);
        assertEq(m.totalPaid(), 0);
        assertEq(m.feesAccrued(), 0);
        assertEq(m.rightsReserved(), 0);
        assertEq(address(m).balance, 0);
    }

    function test_deadline_equality_and_later_approvals() public {
        uint256 a = _o(A, 20 ether, 20 ether, 20 ether, 300_000);
        uint256 b = _o(B, 20 ether, 20 ether, 20 ether, 300_000);
        uint256 c = _o(C, 20 ether, 20 ether, 20 ether, 300_000);
        _start();
        _submit();
        uint64 end = e.reviewEnd();
        vm.expectRevert(MilestoneEscrow.TooEarly.selector);
        e.finalizePhase();
        _approve(A, a);
        vm.warp(end - 1);
        _approve(B, b); // later approval still counts (20 + 20 >= 30 since threshold hit by A+B)
        assertTrue(e.thresholdReached(0));
        vm.warp(end);
        vm.prank(C);
        vm.expectRevert(MilestoneEscrow.TooLate.selector); // not before the deadline any more
        e.approve(c);
        e.finalizePhase();
        assertEq(e.phase(), 1);
        // duplicate approval / reject after decision
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        e.approve(a);
        // C was silent: its funds are released fee-free and the project continues
        vm.prank(C);
        e.exit(c);
        assertEq(C.balance, 60 ether);
        assertEq(e.feesAccrued(), 0);
        assertEq(uint8(e.state()), uint8(MilestoneEscrow.State.Active));
        // outstanding payable claims survive the phase advance
        e.settle(a, 0);
        e.settle(b, 0);
        assertEq(e.totalPaid(), 40 ether);
        _assertConserved(e);
    }

    function test_double_approve_and_double_reject_revert() public {
        uint256 a = _o(A, 20 ether, 20 ether, 20 ether, 300_000);
        uint256 b = _o(B, 20 ether, 20 ether, 20 ether, 300_000);
        _start();
        _submit();
        _approve(A, a);
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.AlreadyDecided.selector);
        e.approve(a);
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.AlreadyDecided.selector);
        e.reject(a, 0);
        vm.prank(B);
        e.reject(b, 1);
        vm.prank(B);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        e.reject(b, 1);
        vm.prank(B);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        e.approve(b);
    }

    function test_reject_refunds_remaining_fee_free_and_project_continues() public {
        uint256 a = _o(A, 20 ether, 20 ether, 20 ether, 300_000);
        uint256 b = _o(B, 20 ether, 20 ether, 20 ether, 300_000);
        _start();
        _submit();
        _approve(A, a);
        vm.prank(B);
        e.reject(b, 0);
        assertEq(B.balance, 60 ether);
        assertEq(e.rightsReserved(), 300_000); // B's reservation released, A's kept
        // A alone = 20 < 30 → threshold missed → project fails; A refunded in full
        _finalize();
        assertEq(uint8(e.state()), uint8(MilestoneEscrow.State.Failed));
        vm.prank(A);
        e.exit(a);
        assertEq(A.balance, 60 ether);
        assertEq(e.rightsReserved(), 0);
        _assertConserved(e);
    }

    function test_reject_with_threshold_met_by_others_continues() public {
        uint256 a = _o(A, 40 ether, 40 ether, 40 ether, 400_000);
        uint256 b = _o(B, 20 ether, 20 ether, 20 ether, 200_000);
        _start();
        _submit();
        _approve(A, a); // 40 >= 30
        vm.prank(B);
        e.reject(b, 2);
        _finalize();
        assertEq(uint8(e.state()), uint8(MilestoneEscrow.State.Active));
        assertEq(e.phase(), 1);
        e.settle(a, 0);
        assertEq(e.totalPaid(), 40 ether);
        // B left with 60 while A's second phase continues
        assertEq(B.balance, 60 ether);
    }

    // ───────── settlement & rights ─────────
    function test_settle_pays_founder_and_vests_rights_atomically() public {
        uint256 a = _o(A, 30 ether, 30 ether, 30 ether, 600_000);
        _start();
        _submit();
        _approve(A, a);
        assertEq(e.rightsOf(A), 0);
        uint256 before = F.balance;
        vm.prank(C); // permissionless
        e.settle(a, 0);
        assertEq(F.balance - before, 30 ether);
        assertEq(e.rightsOf(A), 200_000); // 1/3 of 600k
        assertEq(e.rightsVested(), 200_000);
        assertEq(e.rightsReserved(), 400_000);
        vm.expectRevert(MilestoneEscrow.NotPayable.selector);
        e.settle(a, 0); // once
        vm.expectRevert(MilestoneEscrow.NotPayable.selector);
        e.settle(a, 1); // not approved
        assertEq(e.founderUnallocated(), 400_000);
    }

    function test_failed_founder_transfer_reverts_payout_and_rights() public {
        RejectingFounder rf = new RejectingFounder();
        MilestoneEscrow m = _deploy(address(rf), _arr(30 ether, 30 ether, 30 ether));
        uint256 a = _offer(m, A, _arr(30 ether, 30 ether, 30 ether), 600_000);
        vm.prank(address(rf));
        m.startWork();
        vm.prank(address(rf));
        m.submitMilestone("u", bytes32(0));
        vm.prank(A);
        m.approve(a);
        vm.expectRevert(MilestoneEscrow.TransferFailed.selector);
        m.settle(a, 0);
        assertFalse(m.settled(a, 0));
        assertEq(m.rightsOf(A), 0);
        assertEq(m.totalPaid(), 0);
        assertEq(m.rightsReserved(), 600_000);
        _assertConserved(m);
    }

    function test_full_run_completes_and_vests_exact_rights() public {
        uint256 a = _o(A, 60 ether, 70 ether, 80 ether, 333_333); // odd rights → rounding
        uint256 b = _o(B, 10 ether, 10 ether, 11 ether, 123_457);
        _start();
        for (uint256 p; p < 3; ++p) {
            _submit();
            _approve(A, a);
            _approve(B, b);
            _finalize();
            e.settle(a, p);
            e.settle(b, p);
        }
        assertEq(uint8(e.state()), uint8(MilestoneEscrow.State.Completed));
        assertEq(e.totalPaid(), 210 ether + 31 ether);
        assertEq(e.rightsOf(A), 333_333); // fully vested at the end, cumulative math loses nothing
        assertEq(e.rightsOf(B), 123_457);
        assertEq(e.rightsReserved(), 0);
        assertEq(e.founderUnallocated(), 1_000_000 - 333_333 - 123_457);
        assertEq(address(e).balance, 0);
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.NothingToRefund.selector);
        e.exit(a);
    }

    function test_no_next_phase_payout_before_its_own_approval() public {
        uint256 a = _o(A, 30 ether, 30 ether, 30 ether, 600_000);
        _start();
        _submit();
        _approve(A, a);
        _finalize();
        vm.expectRevert(MilestoneEscrow.NotPayable.selector);
        e.settle(a, 1);
        assertEq(e.phase(), 1);
    }

    // ───────── deadlines, stop ─────────
    function test_delivery_missed_fails_project_and_refunds_fee_free() public {
        uint256 a = _o(A, 10 ether, 10 ether, 10 ether, 1000);
        vm.warp(t0 + 24 hours + 1); // funding over → work open implicitly
        vm.expectRevert(MilestoneEscrow.TooEarly.selector);
        e.markDeliveryMissed();
        vm.warp(t0 + 25 hours + 1);
        vm.prank(F);
        vm.expectRevert(MilestoneEscrow.TooLate.selector);
        e.submitMilestone("u", bytes32(0));
        e.markDeliveryMissed();
        assertEq(uint8(e.state()), uint8(MilestoneEscrow.State.Failed));
        vm.prank(A);
        e.exit(a);
        assertEq(A.balance, 30 ether);
        assertEq(e.feesAccrued(), 0);
    }

    function test_founder_stop_cannot_erase_payable_claim() public {
        uint256 a = _o(A, 30 ether, 30 ether, 30 ether, 600_000);
        _start();
        _submit();
        vm.prank(F);
        vm.expectRevert(MilestoneEscrow.WrongState.selector); // not during review
        e.stopProject();
        _approve(A, a);
        _finalize();
        vm.prank(F);
        e.stopProject();
        assertEq(uint8(e.state()), uint8(MilestoneEscrow.State.Cancelled));
        e.settle(a, 0); // still payable
        vm.prank(A);
        e.exit(a); // remaining 60 refunded fee-free
        assertEq(A.balance, 60 ether);
        assertEq(e.totalPaid(), 30 ether);
        assertEq(e.rightsOf(A), 200_000);
        assertEq(e.rightsReserved(), 0); // unearned reservation released
        assertEq(address(e).balance, 0);
    }

    // ───────── voluntary exit fee (D45) ─────────
    function test_exit_fee_rates_5_3_1_on_uncommitted_principal() public {
        assertEq(e.feeBps(0), 500);
        assertEq(e.feeBps(1), 300);
        assertEq(e.feeBps(2), 100);
        uint256 a = _o(A, 100 ether, 100 ether, 100 ether, 300_000);
        uint256 b = _o(B, 100 ether, 100 ether, 100 ether, 300_000);
        uint256 c = _o(C, 100 ether, 100 ether, 100 ether, 300_000);
        _start();
        // phase 0: 5% of 300
        (uint256 unc, uint256 fee, uint256 refund, bool prot) = e.exitQuote(a);
        assertEq(unc, 300 ether);
        assertEq(fee, 15 ether);
        assertEq(refund, 285 ether);
        assertFalse(prot);
        vm.prank(A);
        e.exit(a);
        assertEq(A.balance, 285 ether);
        assertEq(e.feesAccrued(), 15 ether);
        assertEq(e.rightsReserved(), 600_000);
        // advance to phase 1: B+C approve phase 0
        _submit();
        _approve(B, b);
        _approve(C, c);
        _finalize();
        // phase 1: 3% of remaining uncommitted 200 = 6
        vm.prank(B);
        e.exit(b);
        assertEq(B.balance, 194 ether);
        assertEq(e.feesAccrued(), 21 ether);
        // B's committed phase-0 tranche stays payable, and its rights vest on settlement
        e.settle(b, 0);
        assertEq(e.rightsOf(B), 100_000);
        assertEq(e.rightsReserved(), 300_000); // only C's unvested units remain reserved
        assertEq(e.rightsVested(), 100_000);
    }

    function test_exit_fee_last_phase_1_percent_and_single_phase_5() public {
        uint256 a = _o(A, 100 ether, 100 ether, 100 ether, 300_000);
        _start();
        for (uint256 p; p < 2; ++p) {
            _submit();
            _approve(A, a);
            _finalize();
        }
        assertEq(e.phase(), 2);
        vm.prank(A);
        e.exit(a); // 1% of 100
        assertEq(A.balance, 99 ether);
        assertEq(e.feesAccrued(), 1 ether);

        uint64[] memory d = new uint64[](1);
        d[0] = t0 + 25 hours;
        uint256[] memory mins = new uint256[](1);
        mins[0] = 1;
        MilestoneEscrow s =
            new MilestoneEscrow(MilestoneEscrow.Config("S", "", F, t0 + 24 hours, REVIEW, mins, d));
        assertEq(s.feeBps(0), 500);
    }

    function test_exit_fee_rounding_and_conservation() public {
        uint256 a = _o(A, 333, 333, 335, 100_000); // 1001 wei, 5% = 50.05 → floor 50
        _start();
        vm.prank(A);
        e.exit(a);
        assertEq(e.feesAccrued(), 50);
        assertEq(e.totalRefunded(), 951);
        assertEq(address(e).balance, 50);
        vm.prank(F);
        e.claimFees();
        assertEq(F.balance, 50);
        assertEq(address(e).balance, 0);
        vm.prank(F);
        vm.expectRevert(MilestoneEscrow.NothingToRefund.selector);
        e.claimFees();
    }

    function test_voluntary_exit_blocked_in_review_and_repeat() public {
        uint256 a = _o(A, 10 ether, 10 ether, 10 ether, 1000);
        uint256 b = _o(B, 40 ether, 40 ether, 40 ether, 1000);
        _start();
        _submit();
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        e.exit(a);
        _approve(B, b);
        _finalize();
        vm.prank(A);
        e.exit(a); // silent in a passed phase → protected, zero fee
        assertEq(e.feesAccrued(), 0);
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.NothingToRefund.selector);
        e.exit(a);
        vm.prank(B);
        vm.expectRevert(MilestoneEscrow.NotInvestor.selector);
        e.exit(a);
    }

    function test_only_funded_investor_wallet_receives_refund() public {
        uint256 a = _o(A, 10 ether, 10 ether, 10 ether, 1000);
        _start();
        vm.prank(B);
        vm.expectRevert(MilestoneEscrow.NotInvestor.selector);
        e.exit(a);
        vm.prank(A);
        e.exit(a);
        assertEq(B.balance, 0);
        assertGt(A.balance, 0);
    }

    function test_unfunded_or_closed_offers_cannot_exit_and_drain() public {
        _o(A, 10 ether, 10 ether, 10 ether, 100_000);
        vm.prank(B);
        uint256 id = e.propose(_arr(10 ether, 10 ether, 10 ether), 100_000, uint64(block.timestamp + 1 hours));
        vm.prank(F);
        e.accept(id);
        vm.prank(B);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        e.exit(id); // accepted, never funded
        vm.prank(B);
        e.closeOffer(id);
        vm.prank(B);
        vm.expectRevert(MilestoneEscrow.WrongState.selector);
        e.exit(id); // closed
        _assertConserved(e);
        assertEq(address(e).balance, 30 ether);
    }

    function test_offer_expiry_capped_and_closable_after_funding_ends() public {
        vm.prank(A);
        vm.expectRevert(MilestoneEscrow.InvalidOffer.selector);
        e.propose(_arr(1, 1, 1), 1, uint64(t0 + 24 hours + 1));
        vm.prank(A);
        uint256 id = e.propose(_arr(1, 1, 1), 1, uint64(t0 + 24 hours));
        vm.prank(F);
        e.accept(id);
        vm.warp(t0 + 24 hours + 1);
        vm.prank(C);
        e.closeOffer(id);
        assertEq(e.rightsReserved(), 0);
    }

    // ───────── factory ─────────
    function test_factory_requires_founder_sender_and_lists_projects() public {
        ProjectFactory f = new ProjectFactory();
        MilestoneEscrow.Config memory c = _cfg(F, _arr(1 ether, 1 ether, 1 ether));
        vm.expectRevert(ProjectFactory.FounderMustBeSender.selector);
        f.createProject(c);
        vm.prank(F);
        address p = f.createProject(c);
        assertEq(f.projectCount(), 1);
        assertEq(f.getProjects()[0], p);
        assertEq(MilestoneEscrow(p).founder(), F);
    }

    function test_invalid_config_reverts() public {
        MilestoneEscrow.Config memory c = _cfg(F, _arr(1 ether, 1 ether, 1 ether));
        c.submitDeadlines[1] = c.submitDeadlines[0] + REVIEW; // needs at least 2x the review window
        vm.expectRevert(MilestoneEscrow.InvalidConfig.selector);
        new MilestoneEscrow(c);
        c = _cfg(F, _arr(1 ether, 0, 1 ether)); // zero minimum
        vm.expectRevert(MilestoneEscrow.InvalidConfig.selector);
        new MilestoneEscrow(c);
        c = _cfg(F, _arr(1 ether, 1 ether, 1 ether));
        c.fundingDeadline = uint64(block.timestamp); // not in the future
        vm.expectRevert(MilestoneEscrow.InvalidConfig.selector);
        new MilestoneEscrow(c);
    }

    // ───────── fuzz: conservation across random decisions ─────────
    function testFuzz_liabilities_conserved(
        uint256 seed,
        uint96 a0,
        uint96 a1,
        uint96 a2,
        uint96 b0,
        uint96 b1,
        uint96 b2
    ) public {
        uint256[3] memory ta = [bound(a0, 1, 1e24), bound(a1, 1, 1e24), bound(a2, 1, 1e24)];
        uint256[3] memory tb = [bound(b0, 1, 1e24), bound(b1, 1, 1e24), bound(b2, 1, 1e24)];
        MilestoneEscrow m = _deploy(F, _arr(bound(seed >> 8, 1, 1e24), 1, 1));
        uint256 a = _offer(m, A, _arr(ta[0], ta[1], ta[2]), 400_001);
        uint256 b = _offer(m, B, _arr(tb[0], tb[1], tb[2]), 333_333);
        vm.prank(F);
        m.startWork();
        for (uint256 p; p < 3 && m.ended() == MilestoneEscrow.End.None; ++p) {
            vm.prank(F);
            m.submitMilestone("u", bytes32(p));
            uint256 pick = (seed >> (p * 3)) & 7;
            if (pick & 1 != 0) {
                vm.prank(A);
                try m.approve(a) {} catch {}
            } else if (pick & 4 != 0) {
                vm.prank(A);
                try m.reject(a, 0) {} catch {}
            }
            if (pick & 2 != 0) {
                vm.prank(B);
                try m.approve(b) {} catch {}
            }
            _assertConserved(m);
            vm.warp(m.reviewEnd());
            m.finalizePhase();
        }
        // resolve everything that can still be claimed
        for (uint256 id; id < 2; ++id) {
            for (uint256 q; q < 3; ++q) {
                if (m.approved(id, q) && m.thresholdReached(q) && !m.settled(id, q)) m.settle(id, q);
            }
            (address inv,,,,,,,,) = m.offer(id);
            if (m.ended() == MilestoneEscrow.End.None) {
                vm.prank(F);
                m.stopProject();
            }
            if (m.uncommittedOf(id) > 0) {
                vm.prank(inv);
                m.exit(id);
            }
        }
        if (m.feesAccrued() > m.feesClaimed()) {
            vm.prank(F);
            m.claimFees();
        }
        _assertConserved(m);
        assertEq(m.totalPaid() + m.totalRefunded() + m.feesClaimed(), m.totalDeposited());
        assertEq(address(m).balance, 0);
        assertEq(m.rightsReserved(), 0);
        assertLe(m.rightsVested(), 733_334);
    }
}
