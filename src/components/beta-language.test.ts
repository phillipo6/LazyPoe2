// @vitest-environment view
// Spanish, Russian, Korean and Traditional Chinese are translated by AI, by a developer who doesn't speak
// them: the language menu, the options and the README say it, with where to report a mistake.
import "../every-language";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { type Component } from "vue";
import readme from "../../README.md?raw";
import releaseText from "../../RELEASE-NOTES.md?raw";
import { click, createViewApp, ViewNode } from "./view-nodes";

const EN = "Beta: translated by AI. The developer doesn't speak this language, so mistakes are likely. Please report them!";
const NEW_ISSUE = "https://github.com/andyanthoine/LazyPoe2/issues/new/choose";
const DISCORD = "https://discord.gg/97XVhFRtr5";

const calls = vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  return { opened: [] as string[], settings: { language: "en", theme: "glass", quitWithGame: false, hotCorner: { enabled: false, corner: "topLeft", delayMs: 1000, inGame: false } } as Record<string, unknown> };
});
vi.mock("@tauri-apps/api/core", () => ({ invoke: async () => null }));
vi.mock("@tauri-apps/api/event", () => ({ listen: async () => () => {} }));
vi.mock("@tauri-apps/plugin-autostart", () => ({ isEnabled: async () => false, enable: async () => {}, disable: async () => {} }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: async (url: string) => void calls.opened.push(url) }));
vi.mock("./ThemePicker.vue", () => ({ default: { render: () => null } }));
vi.mock("./LanguageFlag.vue", () => ({ default: { render: () => null } }));
vi.mock("../settings", async (original) => ({
  ...(await original<object>()),
  getSettings: async () => calls.settings,
  saveSettings: async (change: { language: Language }) => {
    Object.assign(calls.settings, change);
    applyLanguage(change.language); // What App.vue does once the settings are saved.
    return { ...calls.settings };
  },
}));
afterAll(() => { vi.unstubAllGlobals(); });

// After Vue is loaded: without a document, it takes itself for a server.
await import("vue");
vi.stubGlobal("document", { activeElement: null, documentElement: {}, addEventListener() {}, removeEventListener() {} });
// The nodes of these tests can't take the focus: the menu asks them to.
Object.assign(ViewNode.prototype, { focus() {}, contains: () => true, getBoundingClientRect: () => ({ right: 0 }) });
const { default: LanguagePicker } = await import("./LanguagePicker.vue");
const { default: WindowSettings } = await import("./WindowSettings.vue");
const { applyLanguage, BETA_LANGUAGES, language, LANGUAGES, t } = await import("../i18n");
type Language = keyof typeof LANGUAGES;

const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((resolve) => setTimeout(resolve, 0)); };
async function mount(component: unknown, props = {}) {
  const root = new ViewNode("root");
  const app = createViewApp(component as Component, props);
  app.mount(root);
  await settle();
  return { root, app };
}
const notes = (root: ViewNode) => root.all("div", "beta-language");
const flag = (root: ViewNode, code: Language) => root.all("div", "flags")[0]!.all("button").find((b) => b.props["aria-label"] === LANGUAGES[code])!;

beforeEach(() => {
  language.value = "en";
  calls.settings.language = "en";
  calls.opened.length = 0;
});

it("is said of the four languages translated by AI, never of English or French", () => {
  expect([...BETA_LANGUAGES]).toEqual(["es", "ru", "ko", "zh-Hant"]);
});

it("the sentence and its buttons are written in each of these languages, each its own", () => {
  const said = BETA_LANGUAGES.map((code) => { language.value = code; return [EN, "Report on GitHub", "Report on Discord"].map((text) => t(text)); });
  for (const texts of said) for (const text of texts) expect([EN, "Report on GitHub", "Report on Discord"]).not.toContain(text);
  expect(new Set(said.map(([note]) => note)).size).toBe(4);
  expect(said.map(([note]) => note)).toEqual([expect.stringMatching(/^Beta: .*IA/), expect.stringMatching(/^Бета: .*ИИ/), expect.stringMatching(/^베타: AI/), expect.stringMatching(/^測試版：由 AI/)]);
});

describe("the title bar's menu", () => {
  it("marks the four languages Beta, and nothing else", async () => {
    const { root, app } = await mount(LanguagePicker, { compact: true });
    await click(root.all("button")[0]!);
    for (const code of ["fr", ...BETA_LANGUAGES] as Language[]) expect(flag(root, code).all("span", "badge").length, code).toBe(code === "fr" ? 0 : 1);
    expect(notes(root)).toHaveLength(0);
    app.unmount();
  });
  it.each(["es", "ru", "ko", "zh-Hant"] as const)("stays open on the note, in the language just chosen (%s)", async (code) => {
    const { root, app } = await mount(LanguagePicker, { compact: true });
    await click(root.all("button")[0]!);
    await click(flag(root, code));
    await settle();
    expect(language.value).toBe(code);
    expect(notes(root)).toHaveLength(1);
    expect(notes(root)[0]!.all("p")[0]!.text).toBe(t(EN));
    for (const button of notes(root)[0]!.all("button")) await click(button);
    expect(calls.opened).toEqual([NEW_ISSUE, DISCORD]);
    app.unmount();
  });
  it("closes on French, and shows nothing by itself at startup", async () => {
    const { root, app } = await mount(LanguagePicker, { compact: true });
    await click(root.all("button")[0]!);
    await click(flag(root, "fr"));
    await settle();
    expect(root.all("div", "menu")).toHaveLength(0);
    app.unmount();
    language.value = "ko";
    const again = await mount(LanguagePicker, { compact: true });
    expect(notes(again.root)).toHaveLength(0);
    again.app.unmount();
  });
});

describe("Options → Language", () => {
  it.each(["en", "fr", "es", "ru", "ko", "zh-Hant"] as const)("shows the mark and the note for as long as the language is in beta (%s)", async (code) => {
    language.value = code;
    const { root, app } = await mount(WindowSettings);
    const beta = BETA_LANGUAGES.includes(code) ? 1 : 0;
    expect(notes(root)).toHaveLength(beta);
    expect(root.all("div", "language-picker")[0]!.all("span", "badge")).toHaveLength(beta);
    if (beta) expect(notes(root)[0]!.text).toContain(t(EN));
    app.unmount();
  });
});

it("the README says it before the first section, and at the languages, with the links", () => {
  const top = readme.split("\n## ")[0]!;
  const line = readme.split(/\r?\n/).find((l) => l.startsWith("- 🌍"))!;
  for (const text of [top, line]) {
    expect(text).toContain(EN.replace("Beta: ", "").replace("this language", "these languages"));
    expect(text).toContain("../../issues/new");
    expect(text).toContain(DISCORD);
  }
});

it("the release text of 0.3.45 says it in each language, with the links", () => {
  if (!releaseText.includes("LazyPoe2 0.3.45")) return; // Later versions write their own.
  expect(releaseText).toContain(EN.replace("this language", "these languages"));
  for (const code of BETA_LANGUAGES) { language.value = code; expect(releaseText, code).toContain(t(EN)); }
  expect(releaseText.split(NEW_ISSUE).length - 1).toBeGreaterThanOrEqual(6);
  expect(releaseText.split(DISCORD).length - 1).toBeGreaterThanOrEqual(6);
});
