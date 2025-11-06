const hre = require('hardhat');
require('dotenv').config();

async function main() {
    const tokenAddress = process.env.TOKEN_ADDRESS;
    const Faucet = await hre.ethers.getContractFactory('Faucet');
    const faucet = await Faucet.deploy(tokenAddress);
    await faucet.waitForDeployment();
    console.log('Faucet deployed to:', await faucet.getAddress());
}

main().catch(console.error);
