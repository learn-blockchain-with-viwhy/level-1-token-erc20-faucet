const hre = require('hardhat');

async function main() {
    // Get token address from environment variable or command line argument
    const args = process.argv.slice(2);

    // Find token address in arguments or use env variable
    let tokenAddr = process.env.TOKEN_ADDRESS;
    let walletAddr = null;

    // Look for token address (starts with 0x) in arguments
    for (let i = 0; i < args.length; i++) {
        if (args[i].startsWith('0x') && args[i].length === 42) {
            // First 0x address is token, second is wallet (if provided)
            if (!tokenAddr) {
                tokenAddr = args[i];
            } else if (!walletAddr) {
                walletAddr = args[i];
            }
        }
    }

    if (!tokenAddr) {
        throw new Error(
            'Token address not found. Please provide TOKEN_ADDRESS in .env or as argument:\n' +
                '  npx hardhat run scripts/checkBalance.js --network sepolia -- <tokenAddress> [walletAddress]',
        );
    }

    const [signer] = await hre.ethers.getSigners();
    const addressToCheck = walletAddr || signer.address;

    console.log('🪙 Token address:', tokenAddr);
    console.log('👤 Checking balance for:', addressToCheck);

    try {
        const token = await hre.ethers.getContractAt('MyToken', tokenAddr);

        // Verify contract exists by checking if it has code
        const code = await hre.ethers.provider.getCode(tokenAddr);
        if (code === '0x') {
            throw new Error(
                `No contract found at address ${tokenAddr}. Please check the address.`,
            );
        }

        const balance = await token.balanceOf(addressToCheck);
        const formattedBalance = hre.ethers.formatEther(balance);

        console.log('✅ Balance:', formattedBalance, 'MTK');

        // Also show in wei for precision
        console.log('📊 Balance (wei):', balance.toString());
    } catch (error) {
        if (error.reason) {
            console.error('❌ Revert reason:', error.reason);
        } else if (error.code === 'BAD_DATA') {
            console.error(
                '❌ Error: Could not decode contract data. The address might not be a valid ERC20 token contract.',
            );
        }
        throw error;
    }
}

main().catch((error) => {
    console.error('❌ Error:', error.message);
    process.exitCode = 1;
});
