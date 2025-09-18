const hre = require('hardhat');

async function main() {
  const networkName = hre.network.name;
  console.log(`Deploying CertificateRegistry to network: ${networkName}`);

  const CertificateRegistry = await hre.ethers.getContractFactory('CertificateRegistry');
  const registry = await CertificateRegistry.deploy();
  await registry.deployed();

  console.log('CertificateRegistry deployed at:', registry.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});


