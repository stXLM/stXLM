import freighter from "@stellar/freighter-api";
import { Client as VaultClient } from "vault-client";
import { Client as StxlmTokenClient } from "stxlm-token-client";
import { config } from "./config.js";

function userOptions(address: string) {
  return {
    publicKey: address,
    signTransaction: freighter.signTransaction,
  };
}

export function vaultClientFor(address: string): VaultClient {
  return new VaultClient({
    contractId: config.vaultContractId,
    rpcUrl: config.rpcUrl,
    networkPassphrase: config.networkPassphrase,
    ...userOptions(address),
  });
}

export function readOnlyVaultClient(): VaultClient {
  return new VaultClient({
    contractId: config.vaultContractId,
    rpcUrl: config.rpcUrl,
    networkPassphrase: config.networkPassphrase,
  });
}

export function stxlmTokenClientFor(address: string): StxlmTokenClient {
  return new StxlmTokenClient({
    contractId: config.stxlmTokenId,
    rpcUrl: config.rpcUrl,
    networkPassphrase: config.networkPassphrase,
    ...userOptions(address),
  });
}

export const RATE_SCALE = 10_000_000n;
