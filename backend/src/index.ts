import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import { config } from "./config.js";
import { router } from "./api/routes.js";
import { pollEvents } from "./indexer/events.js";
import { recordExchangeRateSample } from "./indexer/rewards.js";
import { startRewardClaimScheduler } from "./scheduler/reward-claims.js";

const POLL_INTERVAL_MS = 5 * 60 * 1000;

async function pollOnce(): Promise<void> {
  try {
    await pollEvents();
    await recordExchangeRateSample();
  } catch (err) {
    console.error("[indexer] poll failed:", err);
  }
}

function startIndexerLoop(): void {
  pollOnce();
  setInterval(pollOnce, POLL_INTERVAL_MS);
}

// Belt-and-suspenders: a rejection that somehow escapes asyncHandler (e.g.
// from a background retry inside the RPC client library) should be logged,
// not take the whole process down.
process.on("unhandledRejection", (err) => {
  console.error("[process] unhandled rejection:", err);
});
process.on("uncaughtException", (err) => {
  console.error("[process] uncaught exception:", err);
});

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api", router);

// Must be registered after all routes: catches errors forwarded via
// asyncHandler's next(err) so a failed RPC call (network blip, bad
// contract state) returns a 502 instead of crashing the whole process -
// Express 4 does not catch rejected promises from async handlers itself.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[api] request failed:", err);
  res.status(502).json({ error: err instanceof Error ? err.message : String(err) });
});

app.listen(config.port, () => {
  console.log(`stXLM backend listening on port ${config.port}`);
  startIndexerLoop();
  if (config.adminSecretKey) {
    startRewardClaimScheduler();
  } else {
    console.log("[reward-claim] ADMIN_SECRET_KEY not set, scheduler disabled");
  }
});
