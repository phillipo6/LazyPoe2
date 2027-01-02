// The Ritual's prices are in released versions, off: GGG hasn't agreed to them. Until the user chose them, nothing is
// downloaded, the window isn't looked for, and what draws them isn't even loaded.
// @ts-expect-error type error without @types/node package
import process from "node:process";
import { build } from "vite";
import { beforeEach, expect, it, vi } from "vitest";
import mod from "../../src-tauri/src/ritual/mod.rs?raw";
import pictures from "../../src-tauri/src/ritual/pictures.rs?raw";
import settings from "../settings.ts?raw";
import tauriConf from "../../src-tauri/tauri.conf.json";
import type { Status } from "./ritual";

const app = vi.hoisted(() => ({ invoke: vi.fn(), listeners: new Map<string, (e: { payload: unknown }) => void>(), loaded: vi.fn() }));
vi.mock("@tauri-apps/api/core", () => ({ invoke: app.invoke }));
vi.mock("@tauri-apps/api/event", () => ({ listen: async (name: string, f: (e: { payload: unknown }) => void) => { app.listeners.set(name, f); return () => {}; } }));
vi.mock("./show", () => { app.loaded(); return { quotesOf: async () => void app.invoke("ritual_quotes") }; });
const { prepareRitual } = await import("./prepare");

const RUST = import.meta.glob<string>("../../src-tauri/src/**/*.rs", { query: "?raw", import: "default", eager: true });
const FRONT = import.meta.glob<string>(["../**/*.{ts,vue}", "!../**/*.test.ts"], { query: "?raw", import: "default", eager: true });
/** The code of one function of mod.rs, up to the next one at the same level. */
const body = (name: string) => new RegExp(`\\nfn ${name}\\b[\\s\\S]*?\\n}|\\npub (?:async )?fn ${name}\\b[\\s\\S]*?\\n}`).exec(mod.replace(/\r/g, ""))![0];
const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); await vi.dynamicImportSettled(); };

const OFF: Status = { on: false, set: null, job: null, unfinished: null, folder: "F" };
const KEPT = { at: 1, count: 1109, bytes: 5e6 };
beforeEach(() => void app.invoke.mockReset());

it.each([["never chosen", OFF], ["turned off, its pictures kept", { ...OFF, set: KEPT }], ["still downloading", { ...OFF, on: true, job: { running: true, again: false, progress: { done: 1, total: 2, bytes: 1 }, error: null, wait: null } }]])("%s: the overlay asks for no price and loads nothing of it", async (_, status) => {
  app.invoke.mockImplementation(async () => status);
  await prepareRitual(() => null);
  app.listeners.get("ritual-status")!({ payload: status });
  await settle();
  expect(app.invoke.mock.calls).toEqual([["ritual_status"]]);
  expect(app.loaded).not.toHaveBeenCalled();
});

it("chosen, with its pictures: its prices are ready before the first press", async () => {
  app.invoke.mockImplementation(async () => ({ ...OFF, on: true, set: KEPT }));
  await prepareRitual(() => null);
  await settle();
  expect(app.invoke.mock.calls).toEqual([["ritual_status"], ["ritual_quotes"]]);
});

it("in Rust: off without its file, which two commands of the options alone write", () => {
  expect(body("chosen")).toContain('dir.join("on").exists()');
  const writers = ["ritual_status", "ritual_download", "ritual_cancel", "ritual_turn", "favours", "show_ritual", "ritual_quotes"].filter((name) => /set_on\(&app, (?:true|on)\)/.test(body(name)));
  expect(writers).toEqual(["ritual_download", "ritual_turn"]);
  // Not among the settings: no default, migration or imported file can turn it on.
  expect(settings).not.toMatch(/ritual/i);
  expect(RUST["../../src-tauri/src/settings.rs"]).not.toMatch(/ritual/i);
});

it("in Rust: off, the screen read stops before it looks for the window, and poe.ninja isn't asked", () => {
  const read = body("favours");
  expect(read.indexOf("if !is_on(app)")).toBeGreaterThan(0);
  expect(read.indexOf("if !is_on(app)")).toBeLessThan(read.indexOf("reader::window("));
  const quotes = body("ritual_quotes");
  expect(quotes.indexOf("if !is_on(&app)")).toBeGreaterThan(0);
  expect(quotes.indexOf("if !is_on(&app)")).toBeLessThan(quotes.indexOf("ask_quotes("));
});

it("pictures are asked for by the Download button alone", () => {
  // One place downloads, one command reaches it, one component calls that, from its buttons.
  expect(Object.entries(RUST).filter(([file, source]) => !file.endsWith("tests.rs") && source.includes("pictures::download(")).map(([file]) => file)).toEqual(["../../src-tauri/src/ritual/mod.rs"]);
  expect(mod.split("pictures::download(")).toHaveLength(2);
  expect(body("ritual_download")).toContain("pictures::download(");
  expect(pictures.split("fn download(")).toHaveLength(2);
  const callers = Object.entries(FRONT).filter(([, source]) => source.includes('"ritual_download"'));
  expect(callers.map(([file]) => file.replace(/^.*\//, ""))).toEqual(["RitualSettings.vue"]);
  const [script, template] = callers[0]![1].split("<template>") as [string, string];
  expect(script.match(/\bdownload\(/g)).toBeNull();
  for (const line of template.split("\n").filter((l) => /\bdownload\(/.test(l))) expect(line).toMatch(/<button [^>]*@click="download\((?:true|false)\)"/);
});

it("none of the pictures comes with the installer", () => {
  expect(JSON.stringify(tauriConf.bundle)).not.toMatch(/resources/);
  expect(Object.keys(import.meta.glob(["./**/*.{png,webp,bin,json}", "../../src-tauri/src/ritual/**/*.{png,webp,bin,json}"]))).toEqual([]);
});

it("what is for the development build alone stays there", () => {
  const places = (files: Record<string, string>, what: RegExp) => Object.entries(files).filter(([, source]) => what.test(source)).map(([file]) => file.replace(/^.*\/src\//, "").replace(/^\.\.\//, ""));
  expect(places(FRONT, /import\.meta\.env\.DEV/)).toEqual(["autostart.ts"]);
  expect(places(RUST, /debug_assertions/)).toEqual(["log.rs"]);
});

it("the interface built for a release keeps it in files of its own, that no window loads at its start", async () => {
  // As `npm run build` does, nothing written.
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    const built = await build({ mode: "production", logLevel: "silent", build: { write: false } });
    const chunks = (Array.isArray(built) ? built : [built]).flatMap((b) => ("output" in b ? b.output : [])).filter((f) => f.type === "chunk");
    const own = /[\\/]src[\\/]ritual[\\/](?!prepare\.ts)/;
    const withIt = new Set(chunks.filter((c) => Object.keys(c.modules).some((m) => own.test(m))).map((c) => c.fileName));
    expect(withIt.size).toBeGreaterThan(1);
    const views = chunks.filter((c) => /(?:Overlay|Labels|Main|Note)View\.vue$/.test(c.facadeModuleId ?? "") || c.isEntry);
    expect(views.length).toBe(5);
    const files = new Map(chunks.map((c) => [c.fileName, c]));
    const loads = (name: string, seen = new Set<string>()): Set<string> => {
      if (!seen.has(name)) { seen.add(name); files.get(name)?.imports.forEach((i) => loads(i, seen)); }
      return seen;
    };
    for (const view of views) expect([...loads(view.fileName)].filter((f) => withIt.has(f)), view.fileName).toEqual([]);
  } finally {
    if (before === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = before;
  }
}, 240_000);
