import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWallet } from "../lib/wallet.js";
import { api } from "../lib/api.js";
import type { UserBalanceResponse, VaultStateResponse } from "../lib/api.js";
import { formatApy, formatXlm } from "../lib/format.js";

export function Dashboard() {
  const { address } = useWallet();
  const [vaultState, setVaultState] = useState<VaultStateResponse | null>(null);
  const [balance, setBalance] = useState<UserBalanceResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getVaultState()
      .then(setVaultState)
      .catch((err) => setLoadError(err instanceof Error ? err.message : String(err)));
  }, []);

  useEffect(() => {
    if (!address) {
      setBalance(null);
      return;
    }
    api
      .getUserBalance(address)
      .then(setBalance)
      .catch((err) => setLoadError(err instanceof Error ? err.message : String(err)));
  }, [address]);

  return (
    <div className="page">
      <h1>Dashboard</h1>
      <p className="page-subtitle">Stake XLM, hold stXLM, watch the exchange rate do the work.</p>
      {loadError && <p className="error">{loadError}</p>}

      <section className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">TVL</span>
          <span className="stat-value">{vaultState ? `${formatXlm(vaultState.tvl)} XLM` : "…"}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">stXLM Supply</span>
          <span className="stat-value">{vaultState ? formatXlm(vaultState.stxlmSupply) : "…"}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">APY (24h)</span>
          {!vaultState && <span className="stat-value">…</span>}
          {vaultState && vaultState.apy24h !== null && (
            <span className="stat-value">{formatApy(vaultState.apy24h)}</span>
          )}
          {vaultState && vaultState.apy24h === null && (
            <span className="stat-value stat-value-muted" title="Needs 24h of exchange-rate history to compute">
              Warming up
            </span>
          )}
        </div>
        <div className="stat-card">
          <span className="stat-label">Exchange Rate</span>
          <span className="stat-value">{vaultState ? formatXlm(vaultState.exchangeRate) : "…"}</span>
        </div>
      </section>

      <section className="panel">
        <h2>Your Position</h2>
        {!address && <p>Connect your wallet to see your balance.</p>}
        {address && !balance && <p>Loading…</p>}
        {address && balance && (
          <div className="stat-grid">
            <div className="stat-card">
              <span className="stat-label">stXLM Balance</span>
              <span className="stat-value">{formatXlm(balance.stxlmBalance)}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">XLM Value</span>
              <span className="stat-value">{formatXlm(balance.xlmValueOfStxlm)}</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Total Earned</span>
              <span className="stat-value">
                {balance.totalEarned ? `${formatXlm(balance.totalEarned)} XLM` : "—"}
              </span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Wallet XLM</span>
              <span className="stat-value">{formatXlm(balance.xlmBalance)}</span>
            </div>
          </div>
        )}
      </section>

      <section className="actions">
        <Link className="button primary" to="/deposit">
          Deposit
        </Link>
        <Link className="button" to="/withdraw">
          Withdraw
        </Link>
      </section>
    </div>
  );
}
