// small knowledge base for "Base" info and common questions.
// Expand as you like.
const KB = [
  {
    match: /what is base|what is base network|what is base blockchain/i,
    answer: `Base is a Layer 2 (L2) built by Coinbase / optimized for scale and low fees. It supports EVM-compatible smart contracts and aims to be developer-friendly for building dApps.`
  },
  {
    match: /testnet|goerli|basegoerli|sepolia|test network/i,
    answer: `Testnets are public networks that mimic mainnet with test tokens. For Base you may use Base testnets (e.g., Base Goerli / Base Sepolia) to deploy and test without spending real funds.`
  },
  {
    match: /how to deploy|deploy contract|deploy smart contract/i,
    answer: `You can compile with Hardhat and deploy using a signer (private key) to the Base RPC. In this repo we provide a script: contract/scripts/deploy.js. Use PRIVATE_KEY and BASE_RPC_URL in .env.`
  },
  {
    match: /what is promptvault|prompt vault/i,
    answer: `PromptVault stores cryptographic provenance of prompts (hashes) on chain so you can prove a prompt existed at a time and associate LLM outputs with a tamper-evident hash.`
  }
];

function answerPrompt(prompt) {
  for (const item of KB) {
    if (item.match.test(prompt)) return item.answer;
  }
  // fallback: simple echo with tips
  return `Echo: ${prompt}\n\nTip: ask "What is Base?" or "How to deploy on Base?" for curated answers.`;
}

module.exports = { answerPrompt };
