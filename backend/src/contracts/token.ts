import { adminKeypair, adminSigner, getNativeTokenClient, getStxlmTokenClient } from "./client.js";
import { config } from "../config.js";

export async function getStxlmBalance(address: string): Promise<bigint> {
  const stxlm = getStxlmTokenClient();
  const tx = await stxlm.balance({ id: address });
  return tx.result;
}

export async function getNativeBalance(address: string): Promise<bigint> {
  const native = getNativeTokenClient();
  const tx = await native.balance({ id: address });
  return tx.result;
}

/**
 * Transfers `amount` of the native token from the admin account into the
 * vault contract - the on-chain half of "harvesting" rewards, which must
 * happen before vault.claim_rewards() is called to record it.
 */
export async function adminTransferNativeToVault(amount: bigint): Promise<void> {
  const native = getNativeTokenClient();
  const admin = adminKeypair();
  const tx = await native.transfer(
    { from: admin.publicKey(), to: config.vaultContractId, amount },
    { publicKey: admin.publicKey(), ...adminSigner() },
  );
  await tx.signAndSend();
}
