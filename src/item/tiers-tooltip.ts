// Hover text listing every tier of a modifier family: shared by the item view and the price check.
import { t } from "../i18n";
import { itemModText } from "../i18n-game";
import { TOOLTIP_DIM, TOOLTIP_HIGHLIGHT } from "../tooltip";
import type { ParsedItem } from "./parser";
import type { ModTier } from "./possible-mods";

export function tiersTooltip(item: ParsedItem, tiers: ModTier[] | undefined, currentTier?: number): string {
  if (!tiers?.length) return "";
  const itemLevel = item.itemLevel ?? 100;
  const lines = tiers.map((tier) => {
    const marks = [
      tier.tier === currentTier ? t("◀ this item") : "",
      tier.level > itemLevel ? t("(needs item level {level})", { level: tier.level }) : "",
    ].filter(Boolean);
    const name = item.language === "fr" || item.language === "ru" || item.language === "ko" || item.language === "zh-Hant" ? "" : `  ${tier.name}`;
    const text = itemModText(tier.text, item.language).replace(/\n/g, " / ");
    const line = `T${tier.tier}${name}  (ilvl ${tier.level}):  ${text}  ${marks.join(" ")}`.trimEnd();
    return tier.tier === currentTier ? TOOLTIP_HIGHLIGHT + line : tier.level > itemLevel ? TOOLTIP_DIM + line : line;
  });
  return [t("All tiers (this item: level {level})", { level: itemLevel }), ...lines].join("\n");
}
