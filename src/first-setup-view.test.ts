// @vitest-environment view
// The first setup in the main window, with a backend that keeps the settings and says whether the game runs
// (src-tauri/src/settings.rs decides who is a new player, tray.rs whether the window may open).
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, type Component } from "vue";
import { click, createViewApp, enter, ViewNode } from "./components/view-nodes";
import { DEFAULT_SHORTCUTS, NO_BINDING } from "./settings";
import { RELEASE_NOTES } from "./whats-new";
import mainView from "./views/MainView.vue?raw";
import titleBar from "./components/TitleBar.vue?raw";

const NOW = RELEASE_NOTES[0]!.version;
const BEFORE = RELEASE_NOTES[1]!.version;

const back = vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {}, clearInterval() {} });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  return {
    settings: {} as Record<string, any>,
    saves: [] as Record<string, any>[],
    broken: false,
    game: false,
    visible: false,
    crash: null as string | null,
    opened: [] as boolean[],
    autostart: false,
    listeners: new Map<string, Set<(event: { payload: unknown }) => void>>(),
  };
});
const tell = (name: string, payload: unknown = null) => { for (const l of back.listeners.get(name) ?? []) l({ payload }); };
vi.mock("@tauri-apps/api/core", () => ({
  invoke: async (command: string, args: any) => {
    if (command === "get_settings") return structuredClone(back.settings);
    if (command === "save_settings") {
      if (back.broken) throw new Error("disk full");
      back.saves.push(args.changes);
      for (const [key, value] of Object.entries(args.changes)) {
        const old = back.settings[key];
        back.settings[key] = old && typeof old === "object" && !Array.isArray(old) ? { ...old, ...(value as object) } : value;
      }
      tell("settings-changed", structuredClone(back.settings));
      return structuredClone(back.settings);
    }
    if (command === "open_by_itself") {
      if (!back.visible && back.game) return false;
      back.visible = true;
      back.opened.push(args.setup);
      if (args.setup) back.settings.setupOpened = true;
      return true;
    }
    if (command === "take_pending_crash") return back.crash;
    return command === "supporter_status" ? false : null;
  },
}));
vi.mock("@tauri-apps/api/event", () => ({
  listen: async (name: string, listener: () => void) => {
    if (!back.listeners.has(name)) back.listeners.set(name, new Set());
    back.listeners.get(name)!.add(listener);
    return () => back.listeners.get(name)!.delete(listener);
  },
}));
vi.mock("@tauri-apps/api/app", () => ({ getVersion: async () => NOW }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: async () => {} }));
vi.mock("@tauri-apps/plugin-autostart", () => ({
  isEnabled: async () => back.autostart,
  enable: async () => { back.autostart = true; },
  disable: async () => { back.autostart = false; },
}));
let bar: ((name: "closing" | "toggleOptions", ...args: unknown[]) => void) | undefined;
vi.mock("./components/TitleBar.vue", () => ({
  default: defineComponent({ emits: ["closing", "toggleOptions"], setup(_, { emit }) { bar = emit as typeof bar; return () => null; } }),
}));
vi.mock("./components/OptionsPanel.vue", () => ({
  default: defineComponent({ emits: ["openSetup"], setup: (_, { emit }) => () => h("button", { class: "open-setup", onClick: () => emit("openSetup") }, "options here") }),
}));
vi.mock("./components/HelpGuide.vue", () => ({ default: { render: () => h("p", "home page") } }));
afterAll(() => { vi.unstubAllGlobals(); });

vi.stubGlobal("document", { activeElement: null, addEventListener() {}, removeEventListener() {}, hasFocus: () => true, documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { toggle() {} } } });
const { default: MainView } = await import("./views/MainView.vue");
const { language } = await import("./i18n");
const { spanishNoteOpen } = await import("./spanish-note");

const settle = async () => { for (let i = 0; i < 8; i++) await new Promise((resolve) => setTimeout(resolve, 0)); await nextTick(); };
let app: ReturnType<typeof createViewApp> | undefined;
let root: ViewNode;
/** Starts the window as the app does: hidden. */
async function start() {
  app?.unmount();
  back.listeners.clear();
  back.visible = false;
  root = new ViewNode("root");
  app = createViewApp(MainView as Component);
  app.mount(root);
  await settle();
}
const player = (own: object = {}) => {
  back.settings = {
    language: "en", checkUpdates: false, overlay: {}, trade: { view: "full" }, shortcuts: structuredClone(DEFAULT_SHORTCUTS),
    altShortcuts: Object.fromEntries(Object.keys(DEFAULT_SHORTCUTS).map((id) => [id, NO_BINDING])), customCommands: [],
    lastSeenVersion: NOW, setupDone: false, setupOpened: false, newPlayer: false, ...own,
  };
};
const newPlayer = { newPlayer: true, trade: { view: "simple" } };
const press = async (text: string) => {
  const found = root.all("button").filter((b) => b.text.trim() === text);
  expect(found, `button "${text}"`).toHaveLength(1);
  await click(found[0]!);
  await settle();
};
const title = () => root.all("h1")[0]?.text ?? "";
const view = () => root.all("input").find((i) => i.props.name === "setup-view" && i.props.checked)?.props.value;
const news = () => root.all("div", "dialog").length;

beforeEach(() => {
  Object.assign(back, { saves: [], opened: [], broken: false, game: false, crash: null, autostart: false });
  language.value = "en";
  spanishNoteOpen.value = false;
});
afterEach(() => { app?.unmount(); app = undefined; });

it("takes a new player through the four steps, Simple chosen, and never comes back", async () => {
  player(newPlayer);
  await start();
  expect(back.opened).toEqual([true]);
  expect(title()).toBe("Welcome to LazyPoe2");
  expect(root.text).not.toContain("Support LazyPoe2");
  expect(root.all("button").some((b) => b.text === "Back")).toBe(false);
  for (const next of ["Your shortcuts", "Price check: which view opens by default?", "Ready. Try it now"]) {
    expect(root.text).toContain("Skip setup");
    await press("Next");
    expect(title()).toBe(next);
    if (next.startsWith("Price")) expect(view()).toBe("simple");
  }
  expect(root.all("kbd").map((k) => k.text)).toEqual([DEFAULT_SHORTCUTS.tradeSearch.label, DEFAULT_SHORTCUTS.modCheck.label, DEFAULT_SHORTCUTS.keepOpen.label]);
  expect(root.all("input").find((i) => i.props.type === "checkbox")!.props.checked).toBe(false);
  await press("Back");
  expect(title()).toBe("Price check: which view opens by default?");
  await press("Next");
  await press("Finish");
  expect(root.text).toContain("home page");
  expect(back.settings).toMatchObject({ setupDone: true, trade: { view: "simple" } });
  // Nothing was saved but its end: the choices already made are the settings'.
  expect(back.saves).toEqual([{ setupDone: true }]);
  await start();
  expect(back.opened).toEqual([true]);
  expect(root.text).toContain("home page");
});

it("leaves Simple to a new player who skips it", async () => {
  player(newPlayer);
  await start();
  await press("Skip setup");
  expect(back.settings).toMatchObject({ setupDone: true, trade: { view: "simple" } });
});

it.each([["full, or never chosen", "full"], ["simple", "simple"]])("shows their settings to who already used it (%s) and keeps them in one click", async (_, saved) => {
  player({ trade: { view: saved }, language: "en" });
  back.settings.shortcuts.tradeSearch = { code: "KeyD", vk: 68, modifiers: ["Alt"], label: "Alt + D" };
  const before = structuredClone(back.settings);
  await start();
  expect(title()).toBe("Your settings, at a glance");
  expect(view()).toBe(saved);
  expect(root.all("kbd").map((k) => k.text)).toContain("Alt + D");
  await press("Keep these settings");
  expect(back.settings).toEqual({ ...before, setupDone: true, setupOpened: true });
});

it("changes one setting and comes back, or goes step by step from the first", async () => {
  player();
  await start();
  await click(root.all("button").filter((b) => b.text === "Change")[1]!);
  await settle();
  expect(title()).toBe("Your shortcuts");
  expect(root.all("ol", "steps")).toHaveLength(0);
  await press("Back to your settings");
  await press("Go step by step");
  expect(title()).toBe("Welcome to LazyPoe2");
  await press("Back");
  expect(title()).toBe("Your settings, at a glance");
  const simple = root.all("input").find((i) => i.props.value === "simple")!;
  await enter(simple, "simple");
  await settle();
  expect(back.settings.trade.view).toBe("simple");
  expect(view()).toBe("simple");
});

it("closed half way with its cross: what was chosen is kept, and it is over", async () => {
  player(newPlayer);
  await start();
  await enter(root.all("input").find((i) => i.props.value === "fr")!, "fr");
  await settle();
  // Translated at once.
  expect(language.value).toBe("fr");
  expect(root.all("button").some((b) => b.text === "Retour")).toBe(false);
  await press(root.all("footer", "setup-foot")[0]!.all("button").slice(-1)[0]!.text);
  bar!("closing", true);
  await settle();
  expect(back.settings).toMatchObject({ language: "fr", setupDone: true });
  await start();
  expect(back.opened).toEqual([true]);
  expect(root.all("footer", "setup-foot")).toHaveLength(0);
});

it("hidden for the game half way: it waits at the same step, and doesn't open by itself again", async () => {
  player(newPlayer);
  await start();
  await press("Next");
  bar!("closing", false);
  back.visible = false;
  back.game = true;
  await settle();
  expect(back.settings.setupDone).toBe(false);
  expect(title()).toBe("Your shortcuts");
  back.game = false;
  tell("game-closed");
  await settle();
  expect(back.opened).toEqual([true]);
  // LazyPoe2 started again meanwhile: there when its window is opened, which it doesn't do.
  await start();
  expect(back.opened).toEqual([true]);
  expect(back.visible).toBe(false);
  expect(title()).toBe("Welcome to LazyPoe2");
});

it("waits for the game to close, or for the player to open the window", async () => {
  player();
  back.game = true;
  await start();
  expect(back.visible).toBe(false);
  expect(back.opened).toEqual([]);
  // Already on the page if the window is opened by hand.
  expect(title()).toBe("Your settings, at a glance");
  back.game = false;
  tell("game-closed");
  await settle();
  expect(back.opened).toEqual([true]);
});

it("opened by hand during the game, then left for it: over the next time only once ended", async () => {
  player();
  back.game = true;
  await start();
  back.visible = true;
  bar!("closing", false);
  await settle();
  expect(back.settings).toMatchObject({ setupOpened: true, setupDone: false });
});

it("comes before What's new, which follows in the same window", async () => {
  player({ lastSeenVersion: BEFORE });
  await start();
  expect(back.opened).toEqual([true]);
  expect(news()).toBe(0);
  await press("Keep these settings");
  expect(news()).toBe(1);
  expect(back.settings.lastSeenVersion).toBe(BEFORE);
  await click(root.all("div", "dialog")[0]!.all("button").slice(-1)[0]!);
  await settle();
  expect(news()).toBe(0);
  expect(back.settings.lastSeenVersion).toBe(NOW);
});

it("What's new, without the setup, waits for the game too, and for an error shown", async () => {
  player({ lastSeenVersion: BEFORE, setupDone: true });
  back.game = true;
  await start();
  expect(back.opened).toEqual([]);
  back.game = false;
  tell("game-closed");
  await settle();
  expect(back.opened).toEqual([false]);
  expect(news()).toBe(1);
  back.crash = "an error";
  await start();
  expect(news()).toBe(1);
  expect(root.all("div", "dialog")[0]!.text).toContain("an error");
});

it("opened again from the options: their settings, no longer marked new, then back to the options", async () => {
  player({ setupDone: true, ...newPlayer });
  await start();
  expect(back.opened).toEqual([]);
  bar!("toggleOptions");
  await settle();
  await click(root.all("button", "open-setup")[0]!);
  await settle();
  expect(title()).toBe("Your settings, at a glance");
  expect(root.all("span", "new")).toHaveLength(0);
  await press("Keep these settings");
  expect(root.text).toContain("options here");
  expect(back.saves).toEqual([]);
});

it("Spanish, chosen here, doesn't open the note about it", async () => {
  player(newPlayer);
  await start();
  await enter(root.all("input").find((i) => i.props.value === "es")!, "es");
  await settle();
  expect(back.settings.language).toBe("es");
  expect(spanishNoteOpen.value).toBe(false);
});

it("says when a choice couldn't be saved, and still lets go", async () => {
  player(newPlayer);
  await start();
  back.broken = true;
  await enter(root.all("input").find((i) => i.props.value === "fr")!, "fr");
  await settle();
  expect(root.text).toContain("The change couldn't be saved.");
  expect(language.value).toBe("en");
  await press("Skip setup");
  expect(root.all("footer", "setup-foot")).toHaveLength(0);
});

it("without a price check key, tells about the mod check only", async () => {
  player(newPlayer);
  back.settings.shortcuts.tradeSearch = NO_BINDING;
  await start();
  for (let i = 0; i < 3; i++) await press("Next");
  expect(root.all("ol", "try")[0]!.text).toContain("Press Alt + V to see its modifiers.");
});

it("starts with Windows only once ticked", async () => {
  player(newPlayer);
  await start();
  for (let i = 0; i < 3; i++) await press("Next");
  const box = () => root.all("input").find((i) => i.props.type === "checkbox")!;
  expect(back.autostart).toBe(false);
  await enter(box(), "on");
  await settle();
  expect(back.autostart).toBe(true);
  expect(box().props.checked).toBe(true);
});

// The title bar is a stand-in above: its real wiring.
it("only the title bar's cross ends it, and only the game coming in front hides it", () => {
  expect(titleBar).toContain('@click="close(true)"');
  expect(titleBar.match(/close\(true\)/g)).toHaveLength(1);
  expect(titleBar).toMatch(/if \(props\.staying\) return;\s*onOutsideFocus\(pinned\.value, close\);/);
  expect(titleBar).toContain('listen("game-in-front", () => { if (props.staying) onOutsideFocus(pinned.value, close); })');
  expect(mainView).toContain(':staying="setupShown"');
  expect(mainView).toContain('@closing="dismissMainView"');
});
