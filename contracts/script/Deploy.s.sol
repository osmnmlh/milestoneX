// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {MockUSD} from "../src/MockUSD.sol";
import {ProjectFactory} from "../src/ProjectFactory.sol";
import {MilestoneEscrow} from "../src/MilestoneEscrow.sol";

/// Deploys MockUSD + ProjectFactory + two independent demo campaigns (for the parallel-pools
/// story): A = Majority mode, B = Optimistic mode. 100 mUSD target, 30/40/30, 120 s review.
///
/// cd contracts
/// Local rehearsal only until native MON support lands. See script/preflight.mjs.
/// Founder of the demo campaigns = the deployer. Investors must be OTHER wallets.
contract Deploy is Script {
    function run() external {
        require(block.chainid == 10143 || block.chainid == 31337, "not Monad testnet");
        vm.startBroadcast();

        MockUSD usd = new MockUSD();
        ProjectFactory factory = new ProjectFactory();
        address a =
            factory.createProject(_cfg("Kampus Kahve Robotu", usd, MilestoneEscrow.ApprovalMode.Majority));
        address b = factory.createProject(
            _cfg("Acik Kaynak Not Uygulamasi", usd, MilestoneEscrow.ApprovalMode.Optimistic)
        );

        vm.stopBroadcast();

        console2.log("NEXT_PUBLIC_MOCKUSD=", address(usd));
        console2.log("NEXT_PUBLIC_FACTORY=", address(factory));
        console2.log("NEXT_PUBLIC_DEMO_A=", a);
        console2.log("NEXT_PUBLIC_DEMO_B=", b);
    }

    function _cfg(string memory name, MockUSD usd, MilestoneEscrow.ApprovalMode mode)
        internal
        view
        returns (MilestoneEscrow.Config memory c)
    {
        uint64 t = uint64(block.timestamp);
        uint256[] memory amts = new uint256[](3);
        amts[0] = 30e6;
        amts[1] = 40e6;
        amts[2] = 30e6;
        uint64[] memory dl = new uint64[](3);
        dl[0] = t + 3 hours;
        dl[1] = t + 5 hours;
        dl[2] = t + 7 hours;
        c = MilestoneEscrow.Config({
            name: name,
            metadataURI: "",
            founder: msg.sender,
            asset: IERC20(address(usd)),
            target: 100e6,
            fundingDeadline: t + 2 hours,
            reviewWindow: 120,
            mode: mode,
            investorPool: 2_000e18,
            founderPool: 8_000e18,
            amounts: amts,
            submitDeadlines: dl
        });
    }
}
