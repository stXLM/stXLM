import { rpc, scValToNative } from "@stellar/stellar-sdk";
import { config } from "../config.js";
import { store } from "../db/storage.js";
import type { VaultEvent } from "../db/models.js";

const server = new rpc.Server(config.rpcUrl, { allowHttp: config.rpcUrl.startsWith("http://") });

const EVENT_TOPICS = new Set<VaultEvent["type"]>([
  "Deposited",
  "RewardsClaimed",
  "UnbondRequested",
  "UnbondClaimed",
  "FeesCollected",
]);

function topicName(raw: string): VaultEvent["type"] | undefined {
  const match = [...EVENT_TOPICS].find((name) => name.toLowerCase() === raw.toLowerCase());
  return match;
}

function toStringMap(value: unknown): Record<string, string> {
  if (typeof value !== "object" || value === null) {
    return { value: String(value) };
  }
  const entries = Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, String(v)]);
  return Object.fromEntries(entries);
}

async function fetchNewEvents(): Promise<VaultEvent[]> {
  const { lastCursor } = store.get();
  const latest = await server.getLatestLedger();

  const filters = [{ contractIds: [config.vaultContractId] }];
  const request: rpc.Api.GetEventsRequest = lastCursor
    ? { filters, cursor: lastCursor, limit: 100 }
    : { filters, startLedger: Math.max(latest.sequence - 100_000, 1), limit: 100 };

  const response = await server.getEvents(request);
  const parsed: VaultEvent[] = [];

  for (const event of response.events) {
    const topicSymbol = scValToNative(event.topic[0]) as string;
    const type = topicName(topicSymbol);
    if (!type) continue;

    const data = toStringMap(scValToNative(event.value));
    // Deposited/UnbondRequested/UnbondClaimed carry the user's address as a
    // second topic (the field marked #[topic] in the contract); surface it
    // in `data` so per-user aggregation (e.g. total deposited) doesn't need
    // to re-decode raw topic XDR.
    if (event.topic.length > 1) {
      data.user = scValToNative(event.topic[1]) as string;
    }

    parsed.push({
      type,
      ledger: event.ledger,
      timestamp: Math.floor(new Date(event.ledgerClosedAt).getTime() / 1000),
      data,
    });
  }

  store.update((draft) => {
    draft.events.push(...parsed);
    draft.lastCursor = response.cursor;
  });

  return parsed;
}

export async function pollEvents(): Promise<VaultEvent[]> {
  return fetchNewEvents();
}

export function getRecentEvents(limit = 50): VaultEvent[] {
  const { events } = store.get();
  return events.slice(-limit).reverse();
}
