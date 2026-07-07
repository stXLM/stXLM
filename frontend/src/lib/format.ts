const STROOPS_PER_XLM = 10_000_000n;

export function stroopsToXlm(amount: string | bigint): number {
  const value = typeof amount === "string" ? BigInt(amount) : amount;
  return Number(value) / Number(STROOPS_PER_XLM);
}

export function xlmToStroops(amount: number): bigint {
  return BigInt(Math.round(amount * Number(STROOPS_PER_XLM)));
}

export function formatXlm(amount: string | bigint, fractionDigits = 4): string {
  return stroopsToXlm(amount).toLocaleString(undefined, {
    maximumFractionDigits: fractionDigits,
  });
}

export function formatApy(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${value.toFixed(2)}%`;
}

export function formatAddress(address: string): string {
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-6)}`;
}
