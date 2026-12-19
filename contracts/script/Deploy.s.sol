// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {ProjectFactory} from "../src/ProjectFactory.sol";
import {MilestoneEscrow} from "../src/MilestoneEscrow.sol";

/// Deploys ProjectFactory + two independent seeded demo campaigns (native testnet MON, D2/D8).
/// Phase minimum approvals are 0.01 / 0.01 / 0.01 MON per campaign (examples only; the protocol
/// has no cap, D29 keeps the demo small). Review window 120 s; funding closes 24 h after creation and
/// submissions are due at 25 / 27 / 29 h (D5). Create fresh campaigns shortly before recording.
///
/// cd contracts
/// forge script script/Deploy.s.sol --rpc-url monad_testnet --account monad-deployer           # dry run
/// forge script script/Deploy.s.sol --rpc-url monad_testnet --account monad-deployer --broadcast
/// Founder of the demo campaigns = the broadcaster. Investors must be OTHER wallets.
contract Deploy is Script {
    function run() external {
        require(block.chainid == 10143 || block.chainid == 31337, "not Monad testnet");
        vm.startBroadcast();
        (, address sender,) = vm.readCallers();

        ProjectFactory factory = new ProjectFactory();
        address a = factory.createProject(_cfg("Kampus Kahve Robotu", sender));
        address b = factory.createProject(_cfg("Acik Kaynak Not Uygulamasi", sender));

        vm.stopBroadcast();

        console2.log("NEXT_PUBLIC_FACTORY=", address(factory));
        console2.log("NEXT_PUBLIC_DEMO_A=", a);
        console2.log("NEXT_PUBLIC_DEMO_B=", b);
    }

    function _cfg(string memory name, address founder)
        internal
        view
        returns (MilestoneEscrow.Config memory c)
    {
        uint64 t = uint64(block.timestamp);
        uint256[] memory mins = new uint256[](3);
        mins[0] = 0.01 ether;
        mins[1] = 0.01 ether;
        mins[2] = 0.01 ether;
        uint64[] memory dl = new uint64[](3);
        dl[0] = t + 25 hours;
        dl[1] = t + 27 hours;
        dl[2] = t + 29 hours;
        c = MilestoneEscrow.Config({
            name: name,
            metadataURI: "",
            founder: founder,
            fundingDeadline: t + 24 hours,
            reviewWindow: 120,
            minApprovals: mins,
            submitDeadlines: dl
        });
    }
}
