import type { UnbondRequest, VaultState } from "vault-client";
import { adminKeypair, adminSigner, getVaultClient } from "./client.js";

export type { UnbondRequest, VaultState };

function adminAuthOptions() {
  return {
    publicKey: adminKeypair().publicKey(),
    ...adminSigner(),
  };
}

export async function getVaultState(): Promise<VaultState> {
  const vault = getVaultClient();
  const tx = await vault.get_vault_state();
  return tx.result.unwrap();
}

export async function getExchangeRate(): Promise<bigint> {
  const vault = getVaultClient();
  const tx = await vault.get_exchange_rate();
  return tx.result;
}

export async function getUserUnbond(address: string): Promise<UnbondRequest | undefined> {
  const vault = getVaultClient();
  const tx = await vault.get_user_unbond({ user: address });
  return tx.result ?? undefined;
}

/**
 * Records a reward harvest. The caller MUST have already transferred
 * `rewardAmount` of the native token into the vault contract's address -
 * this call only updates the vault's internal accounting, it does not pull
 * funds itself. See scheduler/reward-claims.ts for the full sequence.
 */
export async function claimRewards(rewardAmount: bigint): Promise<{ fee: bigint; net: bigint }> {
  const vault = getVaultClient();
  const tx = await vault.claim_rewards({ reward_amount: rewardAmount }, adminAuthOptions());
  const sent = await tx.signAndSend();
  const [fee, net] = sent.result.unwrap();
  return { fee, net };
}

export async function collectProtocolFees(): Promise<bigint> {
  const vault = getVaultClient();
  const tx = await vault.collect_protocol_fees(adminAuthOptions());
  const sent = await tx.signAndSend();
  return sent.result.unwrap();
}
