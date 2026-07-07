import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWallet } from "../lib/wallet.js";
import { api } from "../lib/api.js";
import { vaultClientFor, RATE_SCALE } from "../lib/contracts.js";
import { formatXlm, xlmToStroops } from "../lib/format.js";

export function Withdraw() {
  const { address, connect } = useWallet();
  const [amount, setAmount] = useState("");
  const [exchangeRate, setExchangeRate] = useState<bigint>(RATE_SCALE);
  const [stxlmBalance, setStxlmBalance] = useState<bigint | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getVaultState().then((state) => setExchangeRate(BigInt(state.exchangeRate)));
  }, []);

  const refreshBalance = useCallback(() => {
    if (!address) {
      setStxlmBalance(null);
      return;
    }
    api.getUserBalance(address).then((b) => setStxlmBalance(BigInt(b.stxlmBalance)));
  }, [address]);

  useEffect(() => {
    refreshBalance();
  }, [refreshBalance]);

  const stxlmStroops = amount ? xlmToStroops(Number(amount)) : 0n;
  const expectedXlm = stxlmStroops > 0n ? (stxlmStroops * exchangeRate) / RATE_SCALE : 0n;
  const exceedsBalance = stxlmBalance !== null && stxlmStroops > stxlmBalance;

  function handleMax() {
    if (stxlmBalance === null) return;
    setAmount((Number(stxlmBalance) / Number(RATE_SCALE)).toString());
  }

  async function handleWithdraw() {
    if (!address) {
      await connect();
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const vault = vaultClientFor(address);
      const tx = await vault.request_unbond({ user: address, stxlm_amount: stxlmStroops });
      const sent = await tx.signAndSend();
      const xlmAmount = sent.result.unwrap();
      setStatus(`Unbond requested for ${formatXlm(xlmAmount)} XLM. Ready in 7 days - see Unbonds.`);
      setAmount("");
      refreshBalance();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setStatus(
        message.includes("Error(Contract, #4)")
          ? "Error: insufficient stXLM balance for that amount."
          : `Error: ${message}`,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <h1>Withdraw</h1>
      <div className="panel form">
        <label htmlFor="withdraw-amount">stXLM amount</label>
        <input
          id="withdraw-amount"
          type="number"
          min="0"
          step="0.0000001"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
        />
        {address && (
          <p className="hint">
            Available: {stxlmBalance !== null ? formatXlm(stxlmBalance) : "…"} stXLM{" "}
            <button type="button" onClick={handleMax} disabled={stxlmBalance === null}>
              Max
            </button>
          </p>
        )}
        <p className="hint">You'll get back: {formatXlm(expectedXlm)} XLM</p>
        <p className="hint">A 7-day unbond period is required before you can claim.</p>
        {exceedsBalance && <p className="error">Amount exceeds your stXLM balance.</p>}
        <button
          type="button"
          onClick={handleWithdraw}
          disabled={busy || !amount || stxlmStroops <= 0n || exceedsBalance}
        >
          {!address ? "Connect Wallet" : busy ? "Requesting…" : "Request Unbond"}
        </button>
        {status && <p className="status">{status}</p>}
        <p className="hint">
          Track pending unbonds on the <Link to="/unbonds">Unbonds</Link> page.
        </p>
      </div>
    </div>
  );
}
