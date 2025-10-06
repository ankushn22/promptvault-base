import React, { useState, useEffect } from "react";
import axios from "axios";
import { ethers } from "ethers";
import PromptVaultArtifact from "./artifacts/PromptVault.json"; // copied artifact

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";
const DEFAULT_CONTRACT_ADDRESS =
  import.meta.env.VITE_PROMPTVAULT_ADDRESS ||
  "0x0000000000000000000000000000000000000000";

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [hash, setHash] = useState(null);
  const [txHash, setTxHash] = useState(null);
  const [error, setError] = useState(null);
  const [account, setAccount] = useState(null);
  const [networkName, setNetworkName] = useState(null);
  const [deployedAddress, setDeployedAddress] = useState(DEFAULT_CONTRACT_ADDRESS);

  // auto-detect wallet account change
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on?.("accountsChanged", (accounts) => {
        setAccount(accounts.length ? accounts[0] : null);
      });
      window.ethereum.on?.("chainChanged", () => window.location.reload());
    }
  }, []);

  // ✅ Connect wallet
  const connectWallet = async () => {
    setError(null);
    try {
      if (!window.ethereum) throw new Error("Install MetaMask or any Web3 wallet");

      await window.ethereum.request({ method: "eth_requestAccounts" });

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      const net = await provider.getNetwork();

      setAccount(address);
      setNetworkName(net.name || `chain-${net.chainId}`);
    } catch (err) {
      console.error(err);
      setError(err.message || String(err));
    }
  };

  // ✅ Infer backend response (AI Q&A / base info)
  const callInfer = async () => {
    setError(null);
    setResult(null);
    setTxHash(null);
    if (!prompt || !prompt.trim()) return setError("Please enter a prompt.");
    setLoading(true);
    try {
      const resp = await axios.post(`${BACKEND_URL}/api/infer`, { prompt });
      setResult(resp.data.modelOutput ?? resp.data.output ?? resp.data);
      setHash(resp.data.provenanceHash ?? resp.data.hash ?? null);
    } catch (e) {
      console.error(e);
      setError(e.response?.data?.error || e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  // ✅ Store hash on Base network
  const storeOnChain = async () => {
    setError(null);
    if (!hash) return setError("No provenance hash: run inference first");
    if (!window.ethereum) return setError("Install MetaMask");

    try {
      await window.ethereum.request({ method: "eth_requestAccounts" });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const abi = ["function storePromptHash(bytes32 hash)"];
      const contract = new ethers.Contract(deployedAddress, abi, signer);

      const tx = await contract.storePromptHash("0x" + hash.replace(/^0x/, ""));
      setTxHash(tx.hash);
      await tx.wait();

      alert("✅ Hash stored successfully on Base network!");
    } catch (err) {
      console.error(err);
      setError(err?.message || String(err));
    }
  };

  // ✅ Deploy PromptVault contract using connected wallet
  const deployFromWallet = async () => {
    setError(null);
    if (!window.ethereum) return setError("Install MetaMask");
    try {
      await window.ethereum.request({ method: "eth_requestAccounts" });

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const factory = new ethers.ContractFactory(
        PromptVaultArtifact.abi,
        PromptVaultArtifact.bytecode,
        signer
      );

      const contract = await factory.deploy();
      console.log("Deployment initiated:", contract);

      setDeployedAddress("⏳ Deploying...");
      const deployed = await contract.waitForDeployment();

      const address =
        deployed.target ||
        deployed.address ||
        deployed.deploymentTransaction()?.contractAddress ||
        "Unknown";

      setDeployedAddress(address);
      setTxHash(contract.deploymentTransaction()?.hash || null);

      alert(`✅ Contract deployed successfully at ${address}`);
    } catch (e) {
      console.error(e);
      setError(e?.message || String(e));
    }
  };

  return (
    <div className="container" style={{ fontFamily: "Inter, sans-serif", color: "#e6f7ff", background: "#010820", minHeight: "100vh", padding: "40px" }}>
      <div className="card" style={{ maxWidth: "900px", margin: "0 auto", background: "linear-gradient(180deg, #0a1628, #0f203c)", borderRadius: "14px", padding: "30px", boxShadow: "0 0 20px rgba(0,0,0,0.5)" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 style={{ margin: 0, color: "#00d8ff" }}>PromptVault — Base demo</h1>
            <p style={{ color: "#a3c8e6" }}>Ask about Base, deploy or store prompt provenance on-chain.</p>
          </div>

          <div style={{ textAlign: "right" }}>
            <div>Network: {networkName ?? "—"}</div>
            <div>Account: {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : "Not connected"}</div>
            <button
              onClick={connectWallet}
              style={{
                background: "#00d8ff",
                color: "#000",
                fontWeight: 600,
                padding: "8px 14px",
                borderRadius: "8px",
                border: "none",
                marginTop: "6px",
                cursor: "pointer",
              }}
            >
              {account ? "Connected" : "Connect Wallet"}
            </button>
          </div>
        </header>

        <div style={{ marginTop: "20px" }}>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask about Base, deployment, wallets, or an AI question here..."
            rows={6}
            style={{
              width: "100%",
              borderRadius: "10px",
              padding: "12px",
              fontSize: "15px",
              background: "#081528",
              color: "#fff",
              border: "1px solid #123456",
              resize: "vertical",
            }}
          />

          <div style={{ marginTop: "16px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              onClick={callInfer}
              disabled={loading}
              style={{
                background: "#007bff",
                color: "#fff",
                padding: "10px 18px",
                borderRadius: "8px",
                border: "none",
                fontWeight: 600,
                cursor: "pointer",
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? "Working…" : "Get Inference"}
            </button>

            <button
              onClick={deployFromWallet}
              style={{
                background: "#00ffa3",
                color: "#000",
                padding: "10px 18px",
                borderRadius: "8px",
                border: "none",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Deploy PromptVault (use connected wallet)
            </button>

            <button
              onClick={storeOnChain}
              style={{
                background: "#202945",
                color: "#fff",
                padding: "10px 18px",
                borderRadius: "8px",
                border: "none",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Store hash on chain
            </button>
          </div>

          {error && (
            <div style={{ marginTop: "14px", background: "#330000", color: "#ff8b8b", padding: "10px", borderRadius: "8px" }}>
              ⚠️ {error}
            </div>
          )}

          {result && (
            <div style={{ marginTop: "20px", background: "#081520", padding: "15px", borderRadius: "8px" }}>
              <h3 style={{ marginTop: 0, color: "#00d8ff" }}>Model Output</h3>
              <pre style={{ background: "#000", color: "#8afff7", padding: "10px", borderRadius: "6px", overflowX: "auto" }}>
                {JSON.stringify(result, null, 2)}
              </pre>
              <div style={{ marginTop: "10px" }}>
                <strong>Provenance hash:</strong> <code>{hash ?? "—"}</code>
              </div>
            </div>
          )}

          {deployedAddress && (
            <div style={{ marginTop: "15px", color: "#9fefff" }}>
              <strong>Contract:</strong> {deployedAddress}
            </div>
          )}

          {txHash && (
            <div style={{ marginTop: "8px" }}>
              <strong>Tx:</strong>{" "}
              <a
                href={`https://basescan.org/tx/${txHash}`}
                target="_blank"
                rel="noreferrer"
                style={{ color: "#00d8ff" }}
              >
                {txHash}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
