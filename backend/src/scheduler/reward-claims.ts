import cron from "node-cron";
import { config } from "../config.js";
import { claimRewards, getVaultState } from "../contracts/vault.js";
import { adminTransferNativeToVault } from "../contracts/token.js";
import { store } from "../db/storage.js";
import { recordExchangeRateSample } from "../indexer/rewards.js";

/**
 * Stand-in for a real validator payout feed: derives a plausible daily
 * reward from current TVL at a configured bps rate. Swap this out once the
 * vault is wired to an actual validator/bonding partner.
 */
function estimateDailyReward(totalXlmStaked: bigint): bigint {
  return (totalXlmStaked * BigInt(config.simulatedDailyRewardBps)) / 10_000n;
}

export async function runRewardClaimOnce(): Promise<void> {
  const state = await getVaultState();
  const rewardAmount = estimateDailyReward(state.total_xlm_staked);
  if (rewardAmount <= 0n) {
    console.log("[reward-claim] no stake yet, skipping");
    return;
  }

  await adminTransferNativeToVault(rewardAmount);
  const { fee, net } = await claimRewards(rewardAmount);

  store.update((draft) => {
    draft.lastRewardClaimTime = Math.floor(Date.now() / 1000);
  });
  await recordExchangeRateSample();

  console.log(`[reward-claim] harvested ${rewardAmount} stroops (fee=${fee}, net=${net})`);
}

export function startRewardClaimScheduler(): void {
  cron.schedule(config.rewardClaimCron, () => {
    runRewardClaimOnce().catch((err) => {
      console.error("[reward-claim] failed:", err);
    });
  });
  console.log(`[reward-claim] scheduled with cron "${config.rewardClaimCron}"`);
}
