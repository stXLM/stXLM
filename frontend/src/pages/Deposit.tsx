import { useEffect, useState } from "react";
import { useWallet } from "../lib/wallet.js";
import { api } from "../lib/api.js";
import { vaultClientFor, RATE_SCALE } from "../lib/contracts.js";
import { formatXlm, xlmToStroops } from "../lib/format.js";

export function Deposit() {
  const { address, connect } = useWallet();
  const [amount, setAmount] = useState("");
  const [exchangeRate, setExchangeRate] = useState<bigint>(RATE_SCALE);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getVaultState().then((state) => setExchangeRate(BigInt(state.exchangeRate)));
  }, []);

  const amountStroops = amount ? xlmToStroops(Number(amount)) : 0n;
  const expectedStxlm = amountStroops > 0n ? (amountStroops * RATE_SCALE) / exchangeRate : 0n;

  async function handleDeposit() {
    if (!address) {
      await connect();
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const vault = vaultClientFor(address);
      const tx = await vault.deposit_xlm({ user: address, amount: amountStroops });
      const sent = await tx.signAndSend();
      const minted = sent.result.unwrap();
      setStatus(`Deposited ${amount} XLM, received ${formatXlm(minted)} stXLM.`);
      setAmount("");
    } catch (err) {
      setStatus(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <h1>Deposit</h1>
      <div className="panel form">
        <label htmlFor="deposit-amount">XLM amount</label>
        <input
          id="deposit-amount"
          type="number"
          min="0"
          step="0.0000001"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
        />
        <p className="hint">You'll receive: {formatXlm(expectedStxlm)} stXLM</p>
        <p className="hint">Current exchange rate: {formatXlm(exchangeRate)} XLM per stXLM</p>
        <button type="button" onClick={handleDeposit} disabled={busy || !amount || amountStroops <= 0n}>
          {!address ? "Connect Wallet" : busy ? "Depositing…" : "Deposit"}
        </button>
        {status && <p className="status">{status}</p>}
      </div>
    </div>
  );
}
