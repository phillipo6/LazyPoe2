// @vitest-environment view
import "../every-language";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { type Component } from "vue";
import AdvancedCrafting from "./AdvancedCrafting.vue";
import { click, createViewApp, enter, ViewNode } from "./view-nodes";
import { language } from "../i18n";
import { keepGoal } from "../item/craft-method-goal";
import { parseItem } from "../item/parser";
import { modData } from "../mod-data";
import rareGloves from "../item/fixtures/rare-gloves.txt?raw";

vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener() {} });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
});
beforeAll(() => { vi.stubGlobal("document", { activeElement: null }); });
afterAll(() => { vi.unstubAllGlobals(); });

function open(copy: string) {
  const root = new ViewNode("root");
  const app = createViewApp(AdvancedCrafting as Component, { item: parseItem(copy)!, units: ["exalted"], showChances: true });
  const problems: string[] = [];
  app.config.warnHandler = (message) => problems.push(message);
  app.config.errorHandler = (error) => problems.push(String(error));
  app.mount(root);
  return { root, problems, close: () => app.unmount() };
}
const family = (root: ViewNode, slot: number) => root.all("div", "slot")[slot]!.all("select", "family")[0]!;

it("guides from the goal chosen, opens the step with its omens, and follows the item and its next copy", async () => {
  const first = open(rareGloves);
  const { root } = first;
  expect(root.all("div", "body")).toHaveLength(0);
  await click(root.all("button", "toggle")[0]!);
  const go = () => root.all("div", "guide")[0]!.all("button", "apply")[0]!;
  expect(go().props.disabled).toBe(true);
  await enter(family(root, 0), "prefix:LocalEvasionAndEnergyShield");
  await enter(root.all("div", "slot")[0]!.all("select", "worst")[0]!, "2");
  await enter(family(root, 1), "suffix:FireResistance");
  expect(go().props.disabled).toBe(false);
  await click(go());
  const plan = () => root.all("div", "now")[0]!.text;
  expect(plan()).toContain("Step 5 of 12");
  expect(plan()).toContain("Fracturing Orb");
  // The worst tier accepted, not the best one.
  expect(root.all("ul", "wanted")[0]!.text).toContain("(80-91)% increased Evasion and Energy Shield");
  expect(plan()).toContain("17 %");

  // Opened, marked and added as any other step: the plan follows.
  await click(root.all("p", "action")[0]!.all("button", "apply")[0]!);
  expect(root.all("h3", "name")[0]!.text).toContain("Fracturing Orb");
  await click(root.all("button", "mod-pick")[1]!);
  await click(root.all("div", "stage")[0]!.all("button", "apply")[0]!);
  expect(plan()).toContain("Step 6 of 12");
  expect(root.all("li", "got").map((l) => l.text).join()).toContain("BIG MOD 1");
  expect(first.problems).toEqual([]);
  first.close();

  // The same item copied again in the game, in the other languages of the interface.
  for (const lang of ["fr", "es", "ru", "ko", "zh-Hant"] as const) {
    language.value = lang;
    const again = open(rareGloves.replace('{ Prefix Modifier "Unreal"', '{ Fractured Prefix Modifier "Unreal"'));
    const shown = again.root.all("div", "guide")[0]!.text;
    expect(shown).toContain({ fr: "Étape 6 sur 12", es: "Paso 6 de 12", ru: "Шаг 6 из 12", ko: "12단계 중 6단계", "zh-Hant": "步驟 6，共 12 步" }[lang]);
    expect(shown).not.toMatch(/\b(the|modifier|item|you)\b/i);
    expect(again.problems).toEqual([]);
    again.close();
  }
  language.value = "en";
});

it("offers only what keeps the goal possible, says why, and lets every slot be changed or emptied", async () => {
  const { root, problems, close } = open(rareGloves.replace('{ Prefix Modifier "Unreal"', '{ Fractured Prefix Modifier "Unreal"'));
  // The goal of the test before is kept: it is the same item.
  await click(root.all("div", "guide")[0]!.all("button").find((b) => b.text === "Forget it")!);
  const option = (slot: number, value: string) => family(root, slot).all("option").find((o) => o.props.value === value)!;
  const FIRE = "suffix:FireResistance", COLD = "suffix:ColdResistance", ES = "prefix:LocalEvasionAndEnergyShield";
  expect(option(1, FIRE).props.disabled).toBe(false);
  await enter(family(root, 0), FIRE);
  expect([option(0, FIRE).props.disabled, option(1, FIRE).props.disabled]).toEqual([false, true]);
  expect(option(1, FIRE).text).toContain("— Already BIG MOD 1");
  // Another choice, then none: the other lists are free again at once.
  await enter(family(root, 0), COLD);
  expect([option(1, FIRE).props.disabled, option(1, COLD).props.disabled]).toEqual([false, true]);
  await enter(family(root, 0), "");
  expect([family(root, 0).props.value, option(1, COLD).props.disabled]).toEqual(["", false]);
  // The Fractured modifier is T2 here: T1 alone can't be asked for.
  await enter(family(root, 0), ES);
  const tiers = root.all("div", "slot")[0]!.all("select", "worst")[0]!;
  expect([tiers.props.value, tiers.all("option")[0]!.props.disabled]).toEqual(["2", true]);
  expect(tiers.all("option")[0]!.text).toContain("Fractured one is T2");
  expect(problems).toEqual([]);
  close();
});

it("shows a kept goal its item can't have any more at the slot concerned, to be corrected", async () => {
  const item = parseItem(rareGloves)!;
  keepGoal(item, { big1: { kind: "prefix", type: "LocalPhysicalDamagePercent", tier: 1 }, big2: { kind: "suffix", type: "FireResistance", tier: 5 }, nice3: { kind: "suffix", type: "FireResistance", tier: 5 } }, modData);
  const root = new ViewNode("root");
  const app = createViewApp(AdvancedCrafting as Component, { item, units: ["exalted"], showChances: true });
  app.mount(root);
  const slot = (n: number) => root.all("div", "slot")[n]!;
  expect(root.all("ul", "wanted")).toHaveLength(0); // no plan
  expect(slot(0).text).toContain("Not on this base");
  expect(slot(2).text).toContain("Already BIG MOD 2");
  // What was chosen is still shown.
  expect(family(root, 0).all("option").find((o) => o.props.value === family(root, 0).props.value)!.text).toContain("Physical Damage");
  await enter(family(root, 0), "prefix:LocalEvasionAndEnergyShield");
  await enter(family(root, 2), "");
  await click(root.all("div", "guide")[0]!.all("button", "apply")[0]!);
  expect(root.all("ul", "wanted")).toHaveLength(1);
  app.unmount();
});
