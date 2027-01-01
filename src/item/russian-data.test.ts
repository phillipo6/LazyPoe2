// src/data/local/ru.json against the app's own data: every text goes to Russian and back.
import "../every-language";
import { expect, it } from "vitest";
import instilling from "../data/instilling.json";
import ru from "../data/local/ru.json";
import { modData } from "../mod-data";
import { englishLine, frenchModText, otherStats, statKey } from "./french";
import { parseItem, type ParsedItem } from "./parser";
import { resolveFrench } from "./french";

const mods = [...modData.mods, ...modData.desecrated, ...modData.corruptions, ...(modData.bloodforged ?? [])];
const share = (n: number, of: number) => n / of;

it("covers the app's names and modifiers", () => {
  const bases = Object.keys(modData.bases).filter((b) => !b.startsWith("["));
  expect(bases.filter((b) => !(b in ru.names))).toEqual(["Conscripted Instrument"]);
  expect(Object.keys(modData.exchange ?? {}).filter((n) => !(n in ru.names))).toEqual([]);
  const lines = mods.flatMap((m) => m.text.split("\n"));
  expect(share(lines.filter((l) => frenchModText(l, modData.ru) !== l).length, lines.length)).toBeGreaterThan(0.99);
  expect(Object.keys(ru.passives).length).toBeGreaterThan(900);
});

it("gives back the English stat and its values, in their order", () => {
  const wrong: string[] = [];
  const item = { language: "ru" } as ParsedItem;
  for (const line of new Set(mods.flatMap((m) => m.text.split("\n")))) {
    const local = frenchModText(line, modData.ru);
    if (local === line) continue;
    const numbers = (text: string) => (text.match(/\d+(?:\.\d+)?/g) ?? []).join();
    const back = englishLine(local, modData);
    const known = statKey(back) === statKey(line) || otherStats(local, modData, item).includes(statKey(line));
    if (!known || numbers(back) !== numbers(line) || /#/.test(local)) wrong.push(`${line} | ${local} | ${back}`);
  }
  expect(wrong).toEqual([]);
});

it("finds every base alone, Superior, Exceptional and inside a magic name", () => {
  const wrong: string[] = [];
  const twins = new Map(Object.entries(ru.sameName).flatMap(([name, all]) => all.map((b) => [b, name])));
  for (const [name, base] of Object.entries(ru.bases)) {
    if (twins.has(base)) continue;
    for (const [rarity, label] of [["Обычный", name], ["Обычный", `${name} высокого качества`], ["Обычный", `Образцовые ${name}`], ["Волшебный", `Здоровые ${name} тролля`]]) {
      const item = resolveFrench(parseItem(`Класс предмета: Кольца\nРедкость: ${rarity}\n${label}\n--------\nУровень предмета: 80`)!, modData);
      if (item.baseType !== base) wrong.push(`${label} → ${item.baseType}, not ${base}`);
    }
  }
  expect(wrong).toEqual([]);
  // 7 s alone; several times that when the whole suite and a build share the computer.
}, 120_000);

it("says what an instilled passive gives in Russian", () => {
  const lines = [...new Set((instilling.passives as unknown as [number, string, string][]).flatMap(([, , effect]) => effect.split("\n")).filter(Boolean))];
  const missing = lines.filter((line) => frenchModText(line, modData.ru) === line);
  // Texts the game cuts at another place in Russian.
  expect(missing.length).toBeLessThan(25);
  expect(lines.filter((line) => /#/.test(frenchModText(line, modData.ru)))).toEqual([]);
});
