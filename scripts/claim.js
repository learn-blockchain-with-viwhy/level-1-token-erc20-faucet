const hre = require('hardhat');

async function main() {
    // Get faucet address from command line argument or environment variable
    const faucetAddr = process.env.FAUCET_ADDRESS;

    if (!faucetAddr) {
        throw new Error('FAUCET_ADDRESS environment variable is not set');
    }

    // Get wallet address from command line arguments
    // Usage examples:
    //   npx hardhat run scripts/claim.js --network sepolia -- 0x1234...
    //   npx hardhat run scripts/claim.js --network sepolia -- --account 1
    const args = process.argv.slice(2);

    // Find arguments after '--network' or standalone arguments
    // Skip '--network' and its value, look for '--account' or address
    let accountIndex = -1;
    let addressArg = null;

    for (let i = 0; i < args.length; i++) {
        if (args[i] === '--account' && args[i + 1]) {
            accountIndex = parseInt(args[i + 1]);
            break;
        } else if (
            args[i] !== '--network' &&
            !args[i].startsWith('--') &&
            args[i - 1] !== '--network' &&
            args[i - 1] !== '--account' &&
            args[i].startsWith('0x')
        ) {
            addressArg = args[i];
            break;
        }
    }

    let signer;

    // Get all available signers
    const signers = await hre.ethers.getSigners();

    if (!isNaN(accountIndex) && accountIndex >= 0) {
        // Use account index
        if (accountIndex >= signers.length) {
            throw new Error(
                `Invalid account index: ${accountIndex}. Available accounts: 0-${
                    signers.length - 1
                }`,
            );
        }
        signer = signers[accountIndex];
        console.log(`📋 Using account index: ${accountIndex}`);
    } else if (addressArg) {
        // Use provided address
        const targetAddress = addressArg;
        signer = signers.find(
            (s) => s.address.toLowerCase() === targetAddress.toLowerCase(),
        );
        if (!signer) {
            console.log('📋 Available accounts:');
            signers.forEach((s, i) => {
                console.log(`   [${i}] ${s.address}`);
            });
            throw new Error(
                `Address ${targetAddress} not found in available accounts. Please use one of the addresses above or use --account <index>`,
            );
        }
        console.log(`📋 Using provided address: ${targetAddress}`);
    } else {
        // Use default (first account)
        signer = signers[0];
        console.log('📋 Using default account (first available)');
        if (signers.length > 1) {
            console.log('\n💡 Tip: You can specify an account with:');
            console.log(
                '   npx hardhat run scripts/claim.js --network sepolia -- --account 1',
            );
            console.log('   or');
            console.log(
                '   npx hardhat run scripts/claim.js --network sepolia -- 0xYourAddress',
            );
            console.log('\n📋 Available accounts:');
            signers.forEach((s, i) => {
                console.log(`   [${i}] ${s.address}`);
            });
            console.log('');
        }
    }

    console.log('🚰 Claiming tokens from faucet:', faucetAddr);
    console.log('📝 Claiming as:', signer.address);

    const faucet = await hre.ethers.getContractAt('Faucet', faucetAddr);

    // Check cooldown period
    const lastClaimed = await faucet.lastClaimed(signer.address);
    const cooldown = await faucet.COOLDOWN();
    const currentTime = Math.floor(Date.now() / 1000);
    const timeSinceLastClaim = currentTime - Number(lastClaimed);

    if (lastClaimed > 0 && timeSinceLastClaim < Number(cooldown)) {
        const hoursRemaining = (Number(cooldown) - timeSinceLastClaim) / 3600;
        throw new Error(
            `⏰ Cooldown period not passed. Please wait ${hoursRemaining.toFixed(
                2,
            )} more hours before claiming again.`,
        );
    }

    // Check token contract and faucet permissions
    const tokenAddress = await faucet.token();
    const token = await hre.ethers.getContractAt('MyToken', tokenAddress);
    const tokenOwner = await token.owner();

    console.log('🔍 Token address:', tokenAddress);
    console.log('👤 Token owner:', tokenOwner);
    console.log('🔗 Faucet address:', faucetAddr);

    if (tokenOwner.toLowerCase() !== faucetAddr.toLowerCase()) {
        console.warn(
            '⚠️  WARNING: The faucet is not the owner of the token contract!',
        );
        console.warn(
            '   The faucet needs to be the owner to mint tokens. Please transfer ownership:',
        );
        console.warn(`   token.transferOwnership("${faucetAddr}")`);
    }

    console.log('⏳ Submitting claim transaction...');
    const tx = await faucet.claim();
    console.log('📝 Transaction hash:', tx.hash);
    console.log('⏳ Waiting for confirmation...');

    const receipt = await tx.wait();
    console.log('✅ Claimed successfully!');
    console.log('📊 Block number:', receipt.blockNumber);
    console.log('💰 Gas used:', receipt.gasUsed.toString());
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
