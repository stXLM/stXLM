import { getExchangeRate, getVaultState } from "../contracts/vault.js";
import { store } from "../db/storage.js";
import type { ExchangeRateSample } from "../db/models.js";

const RATE_SCALE = 10_000_000n; // matches the contract's 1e7 scaling
const DAY_SECONDS = 24 * 60 * 60;

export interface APYMetrics {
  currentExchangeRate: string;
  tvl: string;
  stxlmCirculation: string;
  dailyRewardPercentage: number | null;
  apy24h: number | null;
  apy7d: number | null;
  lastRewardClaimTime: number | null;
}

export async function recordExchangeRateSample(): Promise<ExchangeRateSample> {
  const [rate, state] = await Promise.all([getExchangeRate(), getVaultState()]);
  const sample: ExchangeRateSample = {
    timestamp: Math.floor(Date.now() / 1000),
    exchangeRate: rate.toString(),
    totalXlmStaked: state.total_xlm_staked.toString(),
    totalStxlmMinted: state.total_stxlm_minted.toString(),
  };
  store.update((draft) => {
    draft.exchangeRateHistory.push(sample);
    // Keep ~90 days of samples assuming hourly polling; avoids unbounded growth.
    if (draft.exchangeRateHistory.length > 90 * 24) {
      draft.exchangeRateHistory.splice(0, draft.exchangeRateHistory.length - 90 * 24);
    }
  });
  return sample;
}

function findSampleAtOrBefore(samples: ExchangeRateSample[], targetTimestamp: number): ExchangeRateSample | undefined {
  let candidate: ExchangeRateSample | undefined;
  for (const sample of samples) {
    if (sample.timestamp <= targetTimestamp) {
      candidate = sample;
    } else {
      break;
    }
  }
  return candidate;
}

function annualizedReturn(oldRate: bigint, newRate: bigint, elapsedSeconds: number): number | null {
  if (oldRate <= 0n || elapsedSeconds <= 0) return null;
  const growth = Number(newRate - oldRate) / Number(oldRate);
  const periodsPerYear = (365 * DAY_SECONDS) / elapsedSeconds;
  return growth * periodsPerYear * 100;
}

export async function calculateAPY(): Promise<APYMetrics> {
  const { exchangeRateHistory, lastRewardClaimTime } = store.get();
  const [currentRate, state] = await Promise.all([getExchangeRate(), getVaultState()]);
  const now = Math.floor(Date.now() / 1000);

  const sample24h = findSampleAtOrBefore(exchangeRateHistory, now - DAY_SECONDS);
  const sample7d = findSampleAtOrBefore(exchangeRateHistory, now - 7 * DAY_SECONDS);

  const apy24h = sample24h
    ? annualizedReturn(BigInt(sample24h.exchangeRate), currentRate, now - sample24h.timestamp)
    : null;
  const apy7d = sample7d
    ? annualizedReturn(BigInt(sample7d.exchangeRate), currentRate, now - sample7d.timestamp)
    : null;

  const dailyRewardPercentage =
    sample24h && sample24h.exchangeRate !== "0"
      ? (Number(currentRate - BigInt(sample24h.exchangeRate)) / Number(sample24h.exchangeRate)) * 100
      : null;

  return {
    currentExchangeRate: currentRate.toString(),
    tvl: state.total_xlm_staked.toString(),
    stxlmCirculation: state.total_stxlm_minted.toString(),
    dailyRewardPercentage,
    apy24h,
    apy7d,
    lastRewardClaimTime,
  };
}

export { RATE_SCALE };
