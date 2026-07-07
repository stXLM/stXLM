import { Keypair, contract } from "@stellar/stellar-sdk";
import { Client as VaultClient } from "vault-client";
import { Client as StxlmTokenClient } from "stxlm-token-client";
import { Client as NativeTokenClient } from "native-token-client";
import { config } from "../config.js";

export function adminKeypair(): Keypair {
  if (!config.adminSecretKey) {
    throw new Error("ADMIN_SECRET_KEY is not configured");
  }
  return Keypair.fromSecret(config.adminSecretKey);
}

export function adminSigner() {
  const keypair = adminKeypair();
  return contract.basicNodeSigner(keypair, config.networkPassphrase);
}

let vault: VaultClient | undefined;
export function getVaultClient(): VaultClient {
  vault ??= new VaultClient({
    contractId: config.vaultContractId,
    rpcUrl: config.rpcUrl,
    networkPassphrase: config.networkPassphrase,
  });
  return vault;
}

let stxlmToken: StxlmTokenClient | undefined;
export function getStxlmTokenClient(): StxlmTokenClient {
  stxlmToken ??= new StxlmTokenClient({
    contractId: config.stxlmTokenId,
    rpcUrl: config.rpcUrl,
    networkPassphrase: config.networkPassphrase,
  });
  return stxlmToken;
}

// The native XLM asset is a built-in Stellar Asset Contract rather than one
// of our own wasm builds. The dynamic contract.Client.from() spec-fetch path
// crashes for built-in (non-wasm) contracts, so this binding was generated
// offline instead via `stellar contract bindings typescript --contract-id
// <native SAC id> --network testnet` (see packages/native-token-client).
let nativeToken: NativeTokenClient | undefined;
export function getNativeTokenClient(): NativeTokenClient {
  nativeToken ??= new NativeTokenClient({
    contractId: config.nativeTokenId,
    rpcUrl: config.rpcUrl,
    networkPassphrase: config.networkPassphrase,
  });
  return nativeToken;
}
