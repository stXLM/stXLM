import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  rpcUrl: process.env.STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org",
  networkPassphrase:
    process.env.STELLAR_NETWORK_PASSPHRASE ?? "Test SDF Network ; September 2015",
  vaultContractId: required("VAULT_CONTRACT_ID"),
  stxlmTokenId: required("STXLM_TOKEN_ID"),
  nativeTokenId: required("NATIVE_TOKEN_ID"),
  adminSecretKey: process.env.ADMIN_SECRET_KEY,
  port: Number(process.env.PORT ?? 3001),
  logLevel: process.env.LOG_LEVEL ?? "info",
  rewardClaimCron: process.env.REWARD_CLAIM_CRON ?? "0 0 * * *",
  simulatedDailyRewardBps: Number(process.env.SIMULATED_DAILY_REWARD_BPS ?? 3),
};
