import type { Request, Response } from "express";
import { getVaultState } from "../../contracts/vault.js";
import { calculateAPY } from "../../indexer/rewards.js";

export async function getVaultStateHandler(_req: Request, res: Response): Promise<void> {
  const [state, apy] = await Promise.all([getVaultState(), calculateAPY()]);
  res.json({
    tvl: state.total_xlm_staked.toString(),
    stxlmSupply: state.total_stxlm_minted.toString(),
    exchangeRate: state.exchange_rate.toString(),
    protocolFeeRate: state.protocol_fee_rate,
    protocolFeeAccrued: state.protocol_fee_accrued.toString(),
    feeTreasury: state.fee_treasury,
    validatorAddress: state.validator_address,
    apy24h: apy.apy24h,
  });
}

export async function getVaultApyHandler(_req: Request, res: Response): Promise<void> {
  const apy = await calculateAPY();
  res.json({
    currentApy24h: apy.apy24h,
    currentApy7d: apy.apy7d,
    dailyRewardPercentage: apy.dailyRewardPercentage,
    lastRewardClaimTime: apy.lastRewardClaimTime,
  });
}
