require('dotenv').config();
require('@nomicfoundation/hardhat-toolbox');

const {
  SEPOLIA_RPC_URL = '',
  MUMBAI_RPC_URL = '',
  PRIVATE_KEY = ''
} = process.env;

module.exports = {
  solidity: {
    version: '0.8.20',
    settings: { optimizer: { enabled: true, runs: 500 } }
  },
  networks: {
    sepolia: {
      url: SEPOLIA_RPC_URL || undefined,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : undefined
    },
    mumbai: {
      url: MUMBAI_RPC_URL || undefined,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : undefined
    }
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY || process.env.POLYGONSCAN_API_KEY || ''
  }
};


