import { Router } from "express";
import { getVaultApyHandler, getVaultStateHandler } from "./handlers/vault.js";
import { getUserBalanceHandler, getUserUnbondsHandler } from "./handlers/user.js";
import { getHealthHandler } from "./handlers/health.js";
import { cacheFor } from "./middleware/cache.js";
import { asyncHandler } from "./asyncHandler.js";

export const router = Router();

router.get("/vault/state", cacheFor(30_000), asyncHandler(getVaultStateHandler));
router.get("/vault/apy", cacheFor(30_000), asyncHandler(getVaultApyHandler));
router.get("/user/:address/balance", asyncHandler(getUserBalanceHandler));
router.get("/user/:address/unbonds", asyncHandler(getUserUnbondsHandler));
router.get("/health", asyncHandler(getHealthHandler));
