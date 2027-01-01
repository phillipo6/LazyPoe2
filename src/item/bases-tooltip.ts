// Hover text listing the bases of the same kind as an item's: shared by the item view and the price check.
import { short, t } from "../i18n";
import { gameName } from "../i18n-game";
import { TOOLTIP_HIGHLIGHT } from "../tooltip";
import type { ParsedItem } from "./parser";
import { baseTiers, findBaseName, type BaseProps, type ModData } from "./possible-mods";

export const formatDps = (n: number) => (n >= 10 ? Math.round(n).toString() : n.toFixed(1));

function formatBaseProps(p: BaseProps): string {
  const parts: string[] = [];
  if (p.armour) parts.push(`${p.armour} ${short("Armour")}`);
  if (p.evasion) parts.push(`${p.evasion} ${short("Evasion")}`);
  if (p.energyShield) parts.push(`${p.energyShield} ${short("ES")}`);
  if (p.physical) parts.push(`${p.physical[0]}-${p.physical[1]} ${short("Phys")}`);
  if (p.attacksPerSecond) parts.push(`${p.attacksPerSecond} ${short("APS")}`);
  if (p.critChance) parts.push(`${p.critChance}% ${short("Crit")}`);
  return parts.join(", ");
}

/** The bases by level, the item's own marked; "" for an item without a known base (gems, currency…). */
export function basesTooltip(item: ParsedItem, data: ModData): string {
  // The name of a gem or a currency may hold a base's: it still has none.
  const own = item.gem || item.rarity === "Currency" ? undefined : findBaseName(item, data);
  const list = own ? baseTiers(own, data) : [];
  if (!list.length) return "";
  const lines = list.map(({ name, base }) => {
    const mark = name === own ? `  ${t("◀ this item")}` : "";
    const p = base.props;
    const stats = [formatBaseProps(p), p.physical && p.attacksPerSecond ? `${formatDps(((p.physical[0] + p.physical[1]) / 2) * p.attacksPerSecond)} ${t("DPS")}` : ""]
      .filter(Boolean)
      .join(", ");
    const line = `Lv ${base.level}  ${gameName(name)}${stats ? `:  ${stats}` : ""}${mark}`;
    return name === own ? TOOLTIP_HIGHLIGHT + line : line;
  });
  return [t("{n} bases of this type (base values, before quality and mods)", { n: list.length }), ...lines].join("\n");
}
