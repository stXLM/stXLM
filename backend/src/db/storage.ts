import fs from "node:fs";
import path from "node:path";
import type { StoreState } from "./models.js";

const DATA_DIR = path.resolve(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

const EMPTY_STATE: StoreState = {
  exchangeRateHistory: [],
  events: [],
  lastCursor: null,
  lastRewardClaimTime: null,
};

function load(): StoreState {
  if (!fs.existsSync(DATA_FILE)) {
    return { ...EMPTY_STATE };
  }
  try {
    return { ...EMPTY_STATE, ...JSON.parse(fs.readFileSync(DATA_FILE, "utf-8")) };
  } catch {
    return { ...EMPTY_STATE };
  }
}

let state: StoreState = load();

function persist(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));
}

export const store = {
  get(): StoreState {
    return state;
  },
  update(mutator: (draft: StoreState) => void): void {
    mutator(state);
    persist();
  },
};
