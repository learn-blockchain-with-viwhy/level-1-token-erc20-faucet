// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import './MyToken.sol';

contract Faucet {
    MyToken public token;
    uint256 public constant CLAIM_AMOUNT = 10 * 10 ** 18;
    uint256 public constant COOLDOWN = 1 days;

    mapping(address => uint256) public lastClaimed;

    constructor(address tokenAddress) {
        token = MyToken(tokenAddress);
    }

    function claim() external {
        require(
            block.timestamp - lastClaimed[msg.sender] >= COOLDOWN,
            'Please wait 24h between claims'
        );
        lastClaimed[msg.sender] = block.timestamp;
        token.mint(msg.sender, CLAIM_AMOUNT);
    }
}
