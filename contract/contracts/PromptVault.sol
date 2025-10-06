// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract PromptVault {
    address public owner;
    event PromptStored(address indexed who, bytes32 indexed promptHash, uint256 when);

    constructor() {
        owner = msg.sender;
    }

    function storePromptHash(bytes32 hash) public {
        emit PromptStored(msg.sender, hash, block.timestamp);
    }
}
