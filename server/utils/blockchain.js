import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

// ABI and address loader helpers
function loadAbi() {
  const abiPath = path.join(process.cwd(), 'blockchain', 'artifacts', 'contracts', 'CertificateRegistry.sol', 'CertificateRegistry.json');
  if (!fs.existsSync(abiPath)) {
    throw new Error('Contract ABI not found. Build/deploy the contract first.');
  }
  const json = JSON.parse(fs.readFileSync(abiPath, 'utf-8'));
  return json.abi;
}

const DEFAULTS = {
  network: process.env.BLOCKCHAIN_NETWORK || 'sepolia',
  contractAddress: process.env.CERTIFICATE_REGISTRY_ADDRESS || '',
  rpcUrl: process.env.SEPOLIA_RPC_URL || process.env.MUMBAI_RPC_URL || '',
  privateKey: process.env.PRIVATE_KEY || ''
};

export async function getBlockchainClient() {
  const abi = loadAbi();
  const network = DEFAULTS.network;
  const rpcUrl = DEFAULTS.rpcUrl;
  const privateKey = DEFAULTS.privateKey;
  const contractAddress = DEFAULTS.contractAddress;

  if (!rpcUrl || !privateKey || !contractAddress) {
    throw new Error('Blockchain not configured. Set RPC URL, PRIVATE_KEY, and CERTIFICATE_REGISTRY_ADDRESS');
  }

  const provider = new ethers.providers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(privateKey, provider);
  const contract = new ethers.Contract(contractAddress, abi, wallet);

  return {
    issuerAddress: wallet.address,
    network,
    contractAddress,
    hashHexToBytes32(hex) {
      if (!hex.startsWith('0x')) return ethers.utils.hexZeroPad('0x' + hex, 32);
      return ethers.utils.hexZeroPad(hex, 32);
    },
    async addCertificate(docHashBytes32, issuer, metadata) {
      const tx = await contract.addCertificate(docHashBytes32, issuer || wallet.address, metadata || '');
      const receipt = await tx.wait();
      return {
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        contractAddress,
        network
      };
    },
    async verifyCertificate(docHashBytes32) {
      const result = await contract.verifyCertificate(docHashBytes32);
      const exists = result[0];
      const issuer = result[1];
      const timestamp = result[2].toNumber ? result[2].toNumber() : Number(result[2]);
      const metadata = result[3];
      return { exists, issuer, timestamp, metadata, network, contractAddress };
    }
  };
}


