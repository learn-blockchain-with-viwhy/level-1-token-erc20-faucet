const hre = require('hardhat');

async function main() {
    // Get addresses from environment variables
    const tokenAddress = process.env.TOKEN_ADDRESS;
    const faucetAddress = process.env.FAUCET_ADDRESS;

    if (!tokenAddress) {
        throw new Error('TOKEN_ADDRESS environment variable is not set');
    }

    if (!faucetAddress) {
        throw new Error('FAUCET_ADDRESS environment variable is not set');
    }

    console.log('🪙 Token address:', tokenAddress);
    console.log('🚰 Faucet address:', faucetAddress);

    const [signer] = await hre.ethers.getSigners();
    console.log('📝 Transferring ownership as:', signer.address);

    const token = await hre.ethers.getContractAt('MyToken', tokenAddress);
    const currentOwner = await token.owner();

    console.log('👤 Current token owner:', currentOwner);

    if (currentOwner.toLowerCase() !== signer.address.toLowerCase()) {
        throw new Error(
            `❌ You are not the owner of the token contract. Current owner: ${currentOwner}`,
        );
    }

    if (currentOwner.toLowerCase() === faucetAddress.toLowerCase()) {
        console.log(
            '✅ The faucet is already the owner of the token contract.',
        );
        return;
    }

    console.log('⏳ Transferring ownership to faucet...');
    const tx = await token.transferOwnership(faucetAddress);
    console.log('📝 Transaction hash:', tx.hash);
    console.log('⏳ Waiting for confirmation...');

    const receipt = await tx.wait();
    console.log('✅ Ownership transferred successfully!');
    console.log('📊 Block number:', receipt.blockNumber);
    console.log('💰 Gas used:', receipt.gasUsed.toString());

    // Verify the new owner
    const newOwner = await token.owner();
    console.log('👤 New token owner:', newOwner);
}

main().catch((error) => {
    if (error.reason) {
        console.error('❌ Revert reason:', error.reason);
    } else if (error.data) {
        console.error('❌ Error data:', error.data);
    }
    console.error('❌ Error:', error.message);
    process.exitCode = 1;
});
