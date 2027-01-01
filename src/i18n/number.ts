/** 12345 as 12,345; words that are no plain number stay as they are. */
export function grouped(n: string | number): string {
  return String(n).replace(/^\d{4,}$/, (d) => d.replace(/\B(?=(?:\d{3})+$)/g, ","));
}
