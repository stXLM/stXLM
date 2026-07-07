import { config } from "./config.js";

export interface VaultStateResponse {
  tvl: string;
  stxlmSupply: string;
  exchangeRate: string;
  protocolFeeRate: number;
  protocolFeeAccrued: string;
  feeTreasury: string;
  validatorAddress: string;
  apy24h: number | null;
}

export interface VaultApyResponse {
  currentApy24h: number | null;
  currentApy7d: number | null;
  dailyRewardPercentage: number | null;
  lastRewardClaimTime: number | null;
}

export interface UserBalanceResponse {
  xlmBalance: string;
  stxlmBalance: string;
  xlmValueOfStxlm: string;
  totalDeposited: string | null;
  totalEarned: string | null;
}

export interface UnbondResponse {
  stxlmAmount: string;
  xlmAmount: string;
  requestedAt: number;
  readyAt: number;
  status: "pending" | "ready" | "claimed";
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${config.apiBaseUrl}${path}`);
  if (!res.ok) {
    throw new Error(`API request failed: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getVaultState: () => get<VaultStateResponse>("/vault/state"),
  getVaultApy: () => get<VaultApyResponse>("/vault/apy"),
  getUserBalance: (address: string) => get<UserBalanceResponse>(`/user/${address}/balance`),
  getUserUnbonds: (address: string) => get<UnbondResponse[]>(`/user/${address}/unbonds`),
};
