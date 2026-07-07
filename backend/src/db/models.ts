export interface ExchangeRateSample {
  timestamp: number; // unix seconds
  exchangeRate: string; // bigint serialized as string, scaled by 1e7
  totalXlmStaked: string;
  totalStxlmMinted: string;
}

export interface VaultEvent {
  type: "Deposited" | "RewardsClaimed" | "UnbondRequested" | "UnbondClaimed" | "FeesCollected";
  ledger: number;
  timestamp: number;
  data: Record<string, string>;
}

export interface StoreState {
  exchangeRateHistory: ExchangeRateSample[];
  events: VaultEvent[];
  lastCursor: string | null;
  lastRewardClaimTime: number | null;
}
