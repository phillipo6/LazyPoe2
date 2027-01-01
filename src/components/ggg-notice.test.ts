// @vitest-environment view
// GGG asks every public application to show this notice in a visible location
// (https://www.pathofexile.com/developer/docs, "Third-Party Notice"): it may not disappear.
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { type Component } from "vue";
import readme from "../../README.md?raw";
import { createViewApp, ViewNode } from "./view-nodes";

const NOTICE = "This product isn't affiliated with or endorsed by Grinding Gear Games in any way.";

const state = vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener() {}, removeEventListener() {}, clearInterval() {} });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  return { supporter: false };
});
vi.mock("@tauri-apps/api/core", () => ({
  invoke: async (command: string) => (command === "get_settings" ? { language: "en", setupDone: true, checkUpdates: false, overlay: {} } : command === "supporter_status" ? state.supporter : null),
}));
vi.mock("@tauri-apps/api/event", () => ({ listen: async () => () => {} }));
vi.mock("@tauri-apps/api/app", () => ({ getVersion: async () => "0.0.0" }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: async () => {} }));
// The rest of the main window: not what is checked here.
const empty = vi.hoisted(() => () => ({ default: { render: () => null } }));
vi.mock("./TitleBar.vue", empty);
vi.mock("./HelpGuide.vue", empty);
vi.mock("./WhatsNew.vue", empty);
vi.mock("./SpanishNote.vue", empty);
vi.mock("./CrashDialog.vue", empty);
afterAll(() => { vi.unstubAllGlobals(); });

// After Vue is loaded: without a document, it takes itself for a server.
vi.stubGlobal("document", { activeElement: null, documentElement: { dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { toggle() {} } } });
const { default: MainView } = await import("../views/MainView.vue");
const { default: AboutSettings } = await import("./AboutSettings.vue");
const { language } = await import("../i18n");
beforeEach(() => { language.value = "en"; });

async function mount(component: unknown) {
  const root = new ViewNode("root");
  const app = createViewApp(component as Component);
  app.mount(root);
  for (let i = 0; i < 6; i++) await new Promise((resolve) => setTimeout(resolve, 0));
  return { root, app };
}
const notices = (node: ViewNode) => node.all("p").filter((p) => p.text === NOTICE);

it.each([false, true])("the main window shows it outside the scrolling content (supporter: %s)", async (supporter) => {
  state.supporter = supporter;
  const { root, app } = await mount(MainView);
  expect(root.all("footer", "donate-bar")).toHaveLength(supporter ? 0 : 1);
  expect(notices(root)).toHaveLength(1);
  expect(notices(root)[0]!.parent!.hasClass("window")).toBe(true);
  expect(notices(root.all("main")[0]!)).toHaveLength(0);
  app.unmount();
});

it("Options → About shows it", async () => {
  const { root, app } = await mount(AboutSettings);
  expect(notices(root.all("section", "about")[0]!)).toHaveLength(1);
  app.unmount();
});

it("the README has it", () => {
  expect(readme).toContain(NOTICE);
});
