# stXLM

A liquid staking protocol for Stellar. Deposit XLM, receive stXLM, and keep
using it elsewhere while it quietly appreciates against XLM as staking
rewards accrue — no separate claim step, no locked tokens sitting idle.

## How it works

1. **Deposit** — send XLM to the vault, get stXLM back at the current
   exchange rate (1:1 on day one).
2. **Rewards accrue** — a backend job periodically records harvested
   staking rewards into the vault. The protocol keeps 10% as a fee; the
   rest raises the XLM-per-stXLM exchange rate for everyone holding it.
   Your stXLM balance doesn't change — what it's worth does.
3. **Withdraw** — request an unbond for some amount of stXLM; it's burned
   immediately and the XLM value is locked in at that moment (so unbonding
   users stop earning further rewards while they wait, and remaining
   stakers' exchange rate isn't diluted by funds already leaving).
4. **Claim** — after Stellar's 7-day unbonding period, claim the XLM.

The exchange rate — `total_xlm_staked / total_stxlm_minted` — is the whole
mechanism. It only ever moves in one direction (up), by construction: it's
written to on deposit (proportionally, so it can't move the rate) and on
reward claims (which only ever add XLM to the pool).

## Architecture

```text
.
├── contracts/
│   ├── vault/            # LiquidStakingVault: deposits, unbonding, reward accounting
│   └── stxlm_token/      # stXLM fungible token - mint/burn gated to the vault contract
├── packages/
│   ├── vault-client/          # generated TS bindings for the vault contract
│   ├── stxlm-token-client/    # generated TS bindings for the stXLM token
│   └── native-token-client/   # generated TS bindings for the native XLM asset contract
├── backend/               # Express API: event indexer, APY calculator, reward-claim scheduler
├── frontend/              # React app: dashboard, deposit, withdraw, unbonds, analytics
└── brand/                 # logo source + exported PNGs
```

A deliberate design choice worth knowing about: **the vault can't pull
staking rewards on its own.** Soroban contracts can't reach out to a
validator; instead, the backend's scheduler transfers harvested XLM into the
vault's account first, then calls `claim_rewards(amount)` to record it. The
`SIMULATED_DAILY_REWARD_BPS` env var in the backend stands in for a real
validator/bonding-partner payout feed until one exists.

## Contracts

```bash
cargo test --workspace       # unit tests (Soroban SDK testutils, no network)
stellar contract build       # build both contracts to wasm
```

If the contract interface changes, regenerate the TS bindings from the
built wasm:

```bash
stellar contract bindings typescript --wasm target/wasm32v1-none/release/vault.wasm --output-dir packages/vault-client --overwrite
stellar contract bindings typescript --wasm target/wasm32v1-none/release/stxlm_token.wasm --output-dir packages/stxlm-token-client --overwrite
```

`native-token-client` wraps the native XLM asset contract, which is a
built-in (non-wasm) Stellar Asset Contract, so its bindings are generated
differently - from a deployed contract ID rather than a local wasm file:

```bash
stellar contract bindings typescript --contract-id <native SAC id> --network testnet --output-dir packages/native-token-client --overwrite
```

## Backend / Frontend

This is an npm workspace (`backend`, `frontend`, `packages/*`):

```bash
npm install
npm run build --workspace=vault-client
npm run build --workspace=stxlm-token-client
npm run build --workspace=native-token-client
```

Copy `.env.example` to `.env` in `backend/` and `frontend/`, fill in the
deployed contract IDs and RPC URL (plus an admin secret key for the
backend - it needs to sign reward-claim and fee-collection transactions),
then run:

```bash
npm run dev --workspace=backend    # Express API on :3001
npm run dev --workspace=frontend   # Vite dev server on :5173
```

The frontend talks to Soroban directly for anything a connected wallet
signs (deposit, unbond, claim) via Freighter, and to the backend for
everything read-only (vault stats, APY, per-user balances/unbonds).
