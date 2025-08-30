require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// Fill these before deploying
const MONAD_RPC = process.env.MONAD_RPC || "";
const PRIVATE_KEY = process.env.PRIVATE_KEY || "";

module.exports = {
  solidity: {
    version: "0.8.20",
    settings: { optimizer: { enabled: true, runs: 200 } }
  },
  networks: {
    // Replace chainId with Monad testnet's actual chain id when known.
    monadTestnet: {
      url: MONAD_RPC,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : [],
      chainId: undefined // TODO: put the correct chainId here if required
    }
  }
};
