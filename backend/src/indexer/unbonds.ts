import { getUserUnbond } from "../contracts/vault.js";

export type UnbondDisplayStatus = "pending" | "ready" | "claimed";

export interface UnbondState {
  stxlmAmount: string;
  xlmAmount: string;
  requestedAt: number;
  readyAt: number;
  status: UnbondDisplayStatus;
}

// The vault contract only tracks one unbond request per address at a time
// (see UnbondRequest storage keyed by Address), so this returns zero or one
// entries - kept as an array to match the original API shape and leave room
// for multi-unbond support later without a breaking response change.
export async function getUserUnbonds(address: string): Promise<UnbondState[]> {
  const unbond = await getUserUnbond(address);
  if (!unbond) return [];

  const now = Math.floor(Date.now() / 1000);
  const status: UnbondDisplayStatus =
    unbond.status.tag === "Claimed" ? "claimed" : now >= Number(unbond.ready_at) ? "ready" : "pending";

  return [
    {
      stxlmAmount: unbond.stxlm_amount.toString(),
      xlmAmount: unbond.xlm_amount.toString(),
      requestedAt: Number(unbond.requested_at),
      readyAt: Number(unbond.ready_at),
      status,
    },
  ];
}
