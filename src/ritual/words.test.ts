import { afterEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("window", { addEventListener: () => {} });
vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
const { language } = await import("../i18n");
const { GGG_SAYS, problem, say, WORDS } = await import("./words");
const { progressText, setText } = await import("./ritual");
const rust = Object.values(import.meta.glob<string>("../../src-tauri/src/ritual/{mod,pictures}.rs", { query: "?raw", import: "default", eager: true }));

const values = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(String).sort();
afterEach(() => void (language.value = "en"));

it("every language says everything, with the same values, in its own words", () => {
  for (const [code, words] of Object.entries(WORDS)) {
    for (const [key, text] of Object.entries(words)) {
      const english = WORDS.en[key as keyof typeof words];
      expect(values(text), `${code} ${key}`).toEqual(values(english));
      if (code !== "en" && english.split(" ").length > 2) expect(text, `${code} ${key}`).not.toBe(english);
    }
  }
});

describe("what is said before anything is downloaded", () => {
  it("unfinished, what “?” means, what was tried", () => {
    const { badge, unfinished } = WORDS.en;
    expect(badge).toBe("work in progress");
    expect(unfinished).toMatch(/may not work.*may not name every item.*“\?” means that it isn't sure.*game in English.*one screen/);
  });
  it("the measured weight and the server", () => {
    expect(WORDS.en.what).toMatch(/1,100 pictures.*15 MB.*web\.poecdn\.com/);
    expect(WORDS.en.where).toMatch(/about 5 MB/);
  });
  it("GGG's own sentences, word for word in every language", () => {
    expect(GGG_SAYS).toContain("Under no circumstances, without the prior written approval of Grinding Gear Games, may you:");
    expect(GGG_SAYS).toContain("Adapt, reproduce, store, distribute […] any part of the Website, Materials or Services other than in accordance with the Licence.");
    expect(GGG_SAYS).toMatch(/Utilise any automated software or ‘bots’ in relation to your access or use of the Website, Materials or Services\./);
    for (const code of Object.keys(WORDS) as (keyof typeof WORDS)[]) {
      language.value = code;
      expect(say("position", { quote: GGG_SAYS })).toContain(GGG_SAYS);
    }
  });
  it("no approval, the risk for the account, and never that it is allowed", () => {
    expect(WORDS.en.position).toContain("GGG has not agreed to this, and it is a grey area");
    expect(WORDS.en.decide).toMatch(/does not have this written approval.*sanctions on accounts, yours included\. You decide\./);
    expect(WORDS.en.apart).toContain("doesn't make the download approved");
    const all = Object.values(WORDS.en).join(" ");
    expect(all).not.toMatch(/\b(compliant|complies|is allowed|permitted|GGG (?:refused|ignored)|we asked)\b/i);
  });
});

it("every reason a download can stop is known, in every language", () => {
  const said = rust.flatMap((source) => [...source.matchAll(/(?:Failed\((?:if [^"]*)?(?:format!\()?|else \{ format!\(|Err\(|Some\()"([A-Z{][^"]*\.?)"/g)].map((m) => m[1]!));
  expect(said.length).toBeGreaterThan(12);
  language.value = "fr";
  for (const text of said) expect(problem(text.replace("{host}", "web.poecdn.com").replace("{status}", "500").replace("{e}", "disk full")), text).not.toMatch(/^(?:The|A|Too|web\.poecdn\.com (?:didn|can|refused|sent))\b/);
  expect(problem("web.poecdn.com refused (answer 403).")).toBe("web.poecdn.com a refusé (réponse 403).");
  expect(problem("something else")).toBe("something else");
});

it("numbers, sizes and dates as the language writes them", () => {
  language.value = "fr";
  expect(progressText({ done: 312, total: 1109, bytes: 4_160_000 }).replace(/\s/g, " ")).toBe("312 images sur 1 109 · 4,2 Mo reçus");
  expect(setText({ at: 1798700400, count: 1109, bytes: 5_104_766 })).toMatch(/téléchargées le 31 décembre 2026, 5,1 Mo/);
});
