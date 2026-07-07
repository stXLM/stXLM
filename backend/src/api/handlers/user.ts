import type { Request, Response } from "express";
import { getNativeBalance, getStxlmBalance } from "../../contracts/token.js";
import { getExchangeRate } from "../../contracts/vault.js";
import { getUserUnbonds } from "../../indexer/unbonds.js";
import { getRecentEvents } from "../../indexer/events.js";
import { RATE_SCALE } from "../../indexer/rewards.js";

export async function getUserBalanceHandler(req: Request, res: Response): Promise<void> {
  const { address } = req.params;
  const [xlmBalance, stxlmBalance, exchangeRate] = await Promise.all([
    getNativeBalance(address),
    getStxlmBalance(address),
    getExchangeRate(),
  ]);

  const xlmValueOfStxlm = (stxlmBalance * exchangeRate) / RATE_SCALE;

  // Total deposited is derived from the locally-indexed event log, so it's
  // only as complete as the indexer's poll history - a fresh deployment
  // with no indexed history yet will report totalEarned as null.
  const deposited = getRecentEvents(10_000)
    .filter((e) => e.type === "Deposited" && e.data.user === address)
    .reduce((sum, e) => sum + BigInt(e.data.xlm_amount ?? "0"), 0n);

  res.json({
    xlmBalance: xlmBalance.toString(),
    stxlmBalance: stxlmBalance.toString(),
    xlmValueOfStxlm: xlmValueOfStxlm.toString(),
    totalDeposited: deposited > 0n ? deposited.toString() : null,
    totalEarned: deposited > 0n ? (xlmValueOfStxlm - deposited).toString() : null,
  });
}

export async function getUserUnbondsHandler(req: Request, res: Response): Promise<void> {
  const { address } = req.params;
  const unbonds = await getUserUnbonds(address);
  res.json(unbonds);
}
