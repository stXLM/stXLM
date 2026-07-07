import type { Request, Response } from "express";
import { store } from "../../db/storage.js";
import { getVaultState } from "../../contracts/vault.js";

export async function getHealthHandler(_req: Request, res: Response): Promise<void> {
  const { lastRewardClaimTime } = store.get();
  try {
    await getVaultState();
    res.json({
      status: "ok",
      contractReachable: true,
      lastRewardClaimTime,
    });
  } catch (err) {
    res.status(503).json({
      status: "degraded",
      contractReachable: false,
      error: err instanceof Error ? err.message : String(err),
      lastRewardClaimTime,
    });
  }
}
