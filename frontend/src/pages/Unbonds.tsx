import { useCallback, useEffect, useState } from "react";
import { useWallet } from "../lib/wallet.js";
import { api } from "../lib/api.js";
import type { UnbondResponse } from "../lib/api.js";
import { vaultClientFor } from "../lib/contracts.js";
import { formatXlm } from "../lib/format.js";

function daysRemaining(readyAt: number): number {
  const seconds = readyAt - Math.floor(Date.now() / 1000);
  return Math.max(0, Math.ceil(seconds / 86_400));
}

export function Unbonds() {
  const { address, connect } = useWallet();
  const [unbonds, setUnbonds] = useState<UnbondResponse[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => {
    if (!address) return;
    api.getUserUnbonds(address).then(setUnbonds);
  }, [address]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleClaim() {
    if (!address) return;
    setBusy(true);
    setStatus(null);
    try {
      const vault = vaultClientFor(address);
      const tx = await vault.complete_unbond({ user: address });
      const sent = await tx.signAndSend();
      const claimed = sent.result.unwrap();
      setStatus(`Claimed ${formatXlm(claimed)} XLM.`);
      refresh();
    } catch (err) {
      setStatus(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <h1>Unbonds</h1>
      {!address && (
        <div className="panel">
          <p>Connect your wallet to see your unbond requests.</p>
          <button type="button" onClick={connect}>
            Connect Wallet
          </button>
        </div>
      )}
      {address && unbonds.length === 0 && (
        <div className="panel">
          <p>No unbond requests yet.</p>
        </div>
      )}
      {address &&
        unbonds.map((unbond) => (
          <div className="panel" key={unbond.requestedAt}>
            <div className="stat-grid">
              <div className="stat-card">
                <span className="stat-label">stXLM</span>
                <span className="stat-value">{formatXlm(unbond.stxlmAmount)}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">XLM Value</span>
                <span className="stat-value">{formatXlm(unbond.xlmAmount)}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Status</span>
                <span className={`pill pill-${unbond.status}`}>
                  {unbond.status === "pending" ? `Ready in ${daysRemaining(unbond.readyAt)}d` : unbond.status}
                </span>
              </div>
            </div>
            {unbond.status === "ready" && (
              <button type="button" onClick={handleClaim} disabled={busy}>
                {busy ? "Claiming…" : "Claim XLM"}
              </button>
            )}
          </div>
        ))}
      {status && <p className="status">{status}</p>}
    </div>
  );
}
