// The price check's simple view: the few rows of the item it shows, out of all those of the full view.
import type { Picks, TradeRow } from "./trade";

/** Rows shown. */
export const SIMPLE_ROWS = 5;

/** A total and its modifiers say the same thing: the total stands for them, unless they are the ones ticked. */
export function simpleRows(rows: readonly TradeRow[], picks: Picks, most = SIMPLE_ROWS): TradeRow[] {
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const ticked = (r: TradeRow | undefined) => !!r && !!picks[r.key]?.checked;
  const parts = (r: TradeRow) => (r.parts ?? []).map((k) => byKey.get(k)).filter((x): x is TradeRow => !!x);
  const totals = (r: TradeRow) => (r.partOf ?? []).map((k) => byKey.get(k)).filter((x): x is TradeRow => !!x);
  const alone = rows.filter((r) => (r.parts ? ticked(r) || !parts(r).some(ticked) : !totals(r).length || (ticked(r) && !totals(r).some(ticked))));
  const best = (r: TradeRow) => Math.min(r.tier ?? Infinity, ...parts(r).map((p) => p.tier ?? Infinity));
  // What is ticked, best tiers first; then what is worth ticking: a line with a tier or a roll of its own.
  const rank = (r: TradeRow) => (ticked(r) ? 0 : 1);
  const order = new Map(rows.map((r, i) => [r.key, i]));
  // A waystone is its tier first.
  const first = (r: TradeRow) => (r.target.id === "map_tier" ? 0 : 1);
  const chosen = alone
    .filter((r) => ticked(r) || r.group === "map" || r.range || Number.isFinite(best(r)))
    .sort((a, b) => rank(a) - rank(b) || first(a) - first(b) || (best(a) === best(b) ? 0 : best(a) - best(b)) || order.get(a.key)! - order.get(b.key)!)
    .slice(0, most);
  return chosen.sort((a, b) => order.get(a.key)! - order.get(b.key)!);
}

/** "12(11-14)% increased…" → "12% increased…": the roll's range is in the full view. */
export const withoutRanges = (label: string) => label.replace(/(\d)\([^()]*\d-[^()]*\d\)/g, "$1");
