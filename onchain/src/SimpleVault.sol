// SPDX-License-Identifier: MIT
pragma solidity ^0.8.35;

/// @notice Time-locked native-token vault (Piggy Bank).
/// Deployer sets a lock duration at construction. PHRS deposited cannot
/// be withdrawn until the lock expires. Any address can deposit; only
/// the deployer (owner) can withdraw.
contract SimpleVault {
    address public owner;
    uint256 public unlockTime;
    string  public label;

    event Deposited(address indexed sender, uint256 amount, uint256 unlockTime);
    event Withdrawn(address indexed owner, uint256 amount);

    constructor(uint256 lockDurationSeconds, string memory _label) {
        owner      = msg.sender;
        unlockTime = block.timestamp + lockDurationSeconds;
        label      = _label;
    }

    function deposit() external payable {
        require(msg.value > 0, "SimpleVault: must send PHRS");
        emit Deposited(msg.sender, msg.value, unlockTime);
    }

    function withdraw() external {
        require(msg.sender == owner,            "SimpleVault: not owner");
        require(block.timestamp >= unlockTime,  "SimpleVault: still locked");
        uint256 balance = address(this).balance;
        require(balance > 0,                    "SimpleVault: nothing to withdraw");
        payable(owner).transfer(balance);
        emit Withdrawn(owner, balance);
    }

    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }

    function timeLeft() external view returns (uint256) {
        if (block.timestamp >= unlockTime) return 0;
        return unlockTime - block.timestamp;
    }
}
