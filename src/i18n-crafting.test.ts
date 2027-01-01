import "./every-language";
import { expect, it, afterEach } from "vitest";
import ts from "typescript";
import utility from "./item/utility-crafting.ts?raw";
import specialised from "./item/specialised-crafting.ts?raw";
import component from "./components/UtilityCrafts.vue?raw";
import { craftingText } from "./crafting-text";
import { language, t } from "./i18n";
import { utilityData } from "./item/utility-crafting";

afterEach(() => { language.value = "en"; });

it.each(["fr", "es", "ru", "ko", "zh-Hant"] as const)("translates every fixed utility/specialised result in %s", chosen => {
  language.value = chosen;
  const messages: string[] = [];
  for (const source of [utility, specialised]) {
    const visit = (node: ts.Node) => {
      if (ts.isStringLiteral(node) && node.text && (
        ts.isCallExpression(node.parent) && node.parent.expression.getText() === "no" ||
        ts.isPropertyAssignment(node.parent) && ["effect", "limit"].includes(node.parent.name.getText()) ||
        ts.isVariableDeclaration(node.parent) && node.parent.name.getText() === "limit"
      )) messages.push(node.text);
      ts.forEachChild(node, visit);
    };
    visit(ts.createSourceFile("preview.ts", source, ts.ScriptTarget.Latest, true));
  }
  messages.push(...utilityData.catalysts.map(c => c.effect));
  expect(messages.length).toBeGreaterThan(95);
  expect(messages.filter(s => t(s) === s)).toEqual([]);
});

it("translates interpolated values and every line without changing simulation values", () => {
  language.value = "es";
  expect(t("Kalguuran gem level: 5 → 12.")).toBe("Nivel de la gema Kalguuran: 5 → 12.");
  expect(t("Gem quality: 10% → 15%.")).toBe("Calidad de la gema: 10% → 15%.");
  expect(t("Modifier 2: Fire Resistance → equivalent Cold Resistance")).toBe("Modificador 2: Resistencia a Fuego → resistencia equivalente a Hielo");
  expect(t("Verified transformation: Iron Hat → Great Helmet.")).toBe("Transformación verificada: Iron Hat → Great Helmet.");
  expect(t("Copied sockets: unknown. The current base/unique socket limit is not established; no guaranteed new socket count is asserted. One Artificer's Orb per use.")).not.toMatch(/unknown|not established|per use/);
  expect(craftingText("Gem quality: 10% → 15%.\nSupport Gem Sockets: 2 → 3.")).toBe("Calidad de la gema: 10% → 15%.\nEngarces de gemas de asistencia: 2 → 3.");
  // Not taken by the shorter "{pay} {currency} for {get}".
  expect(craftingText("Under the usual limit for this type of item: 0 → 1 Augment Sockets.")).toBe("Con el límite habitual de este tipo de objeto: 0 → 1 engarces de mejoras.");
  language.value = "fr";
  expect(craftingText("Under the usual limit for this type of item: 0 → 1 Augment Sockets.")).toBe("Avec la limite habituelle de ce type d'objet : 0 → 1 châsses d'amélioration.");
  expect(t("150 Exalted Orb for 1 Divine Orb")).toBe("150 Orbe exalté pour 1 Divine Orb");
  expect(component).toContain("t(preview.limit ?? '')");
  expect(component).not.toContain("{{ preview.effect }}");
  expect(component).toContain(':value="name"');
});
