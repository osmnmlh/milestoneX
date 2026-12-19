// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {MilestoneEscrow} from "./MilestoneEscrow.sol";

/// @title ProjectFactory — discovery only. Each project gets its own MilestoneEscrow (payment and
///        rights ledger); the factory never touches funds (no global hot storage).
contract ProjectFactory {
    address[] public projects;

    event ProjectCreated(uint256 indexed id, address indexed escrow, address indexed founder, string name);

    error FounderMustBeSender();

    function createProject(MilestoneEscrow.Config calldata c) external returns (address escrow) {
        if (c.founder != msg.sender) revert FounderMustBeSender();
        escrow = address(new MilestoneEscrow(c));
        projects.push(escrow);
        emit ProjectCreated(projects.length - 1, escrow, msg.sender, c.name);
    }

    function projectCount() external view returns (uint256) {
        return projects.length;
    }

    function getProjects() external view returns (address[] memory) {
        return projects;
    }
}
