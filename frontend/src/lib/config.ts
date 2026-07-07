export const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001/api",
  rpcUrl: import.meta.env.VITE_RPC_URL ?? "https://soroban-testnet.stellar.org",
  networkPassphrase: import.meta.env.VITE_NETWORK_PASSPHRASE ?? "Test SDF Network ; September 2015",
  vaultContractId: import.meta.env.VITE_VAULT_CONTRACT_ID ?? "",
  stxlmTokenId: import.meta.env.VITE_STXLM_TOKEN_ID ?? "",
  nativeTokenId: import.meta.env.VITE_NATIVE_TOKEN_ID ?? "",
};
