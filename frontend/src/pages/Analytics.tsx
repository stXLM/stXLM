import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import type { VaultApyResponse, VaultStateResponse } from "../lib/api.js";
import { formatApy, formatXlm } from "../lib/format.js";

export function Analytics() {
  const [state, setState] = useState<VaultStateResponse | null>(null);
  const [apy, setApy] = useState<VaultApyResponse | null>(null);

  useEffect(() => {
    api.getVaultState().then(setState);
    api.getVaultApy().then(setApy);
  }, []);

  return (
    <div className="page">
      <h1>Analytics</h1>

      <section className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">TVL</span>
          <span className="stat-value">{state ? `${formatXlm(state.tvl)} XLM` : "…"}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">stXLM Circulation</span>
          <span className="stat-value">{state ? formatXlm(state.stxlmSupply) : "…"}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">APY (24h)</span>
          <span className="stat-value">{apy ? formatApy(apy.currentApy24h) : "…"}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">APY (7d)</span>
          <span className="stat-value">{apy ? formatApy(apy.currentApy7d) : "…"}</span>
        </div>
      </section>

      <section className="panel">
        <h2>Reward History</h2>
        <p className="hint">
          Last reward claim:{" "}
          {apy?.lastRewardClaimTime ? new Date(apy.lastRewardClaimTime * 1000).toLocaleString() : "never"}
        </p>
        <p className="hint">
          Daily reward rate:{" "}
          {apy?.dailyRewardPercentage !== null && apy?.dailyRewardPercentage !== undefined
            ? `${apy.dailyRewardPercentage.toFixed(4)}%`
            : "—"}
        </p>
        <p className="hint">
          Full historical charts (7d/30d/all-time) become available once the indexer has accumulated
          enough exchange-rate samples over time.
        </p>
      </section>
    </div>
  );
}
