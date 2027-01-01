// The Ritual's prices are for the beta alone: GGG hasn't agreed to them. A released version must have none of it.
// @ts-expect-error type error without @types/node package
import process from "node:process";
import { build } from "vite";
import { expect, it } from "vitest";
import buildRs from "../../src-tauri/build.rs?raw";
import release from "../../scripts/release.ps1?raw";
import tauriConf from "../../src-tauri/tauri.conf.json";

const RUST = import.meta.glob<string>(["../../src-tauri/src/**/*.rs", "!../../src-tauri/src/ritual/**"], { query: "?raw", import: "default", eager: true });
const CAPS = import.meta.glob<string>("../../src-tauri/capabilities/*.json", { query: "?raw", import: "default", eager: true });

/** Of this feature only: the game's own texts name the Ritual too. */
const OWN = /ritual_(?:status|download|cancel|turn|quotes)|show_ritual|ritual-(?:status|hover|beta)|Ritual rewards|Redownload|Ritual(?:Layer|Settings)/;

it("the interface built for a release has nothing of it", async () => {
  // As `npm run build` does, nothing written.
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    const built = await build({ mode: "production", logLevel: "silent", build: { write: false } });
    const files = (Array.isArray(built) ? built : [built]).flatMap((b) => ("output" in b ? b.output : []));
    const texts = files.map((f) => [f.fileName, f.type === "chunk" ? f.code : String(f.source)] as const);
    expect(texts.length).toBeGreaterThan(5);
    // The rest of the options is there: it is the whole program that was looked at.
    expect(texts.some(([, text]) => text.includes("screenReadColumnColor"))).toBe(true);
    expect(texts.filter(([name, text]) => OWN.test(name) || OWN.test(text)).map(([name]) => name)).toEqual([]);
    expect(files.flatMap((f) => (f.type === "chunk" ? Object.keys(f.modules) : [])).filter((m) => /[\\/]src[\\/]ritual[\\/]/.test(m))).toEqual([]);
  } finally {
    if (before === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = before;
  }
}, 240_000);

it("in Rust, everything that names it is for the development build alone", () => {
  const found: string[] = [];
  for (const [file, source] of Object.entries(RUST)) {
    const lines = source.split(/\r?\n/);
    lines.forEach((line, i) => {
      if (!/\britual(?:::|;)|\bunique_overview\b|\bload_clear\b|\bto_clear_png\b/.test(line) || /^\s*\/\//.test(line)) return;
      // The attribute is right above, or above the `if` this line belongs to.
      if (![1, 2, 3].some((n) => /^\s*#\[cfg\(debug_assertions\)\]$/.test(lines[i - n] ?? ""))) found.push(`${file}: ${line.trim()}`);
    });
  }
  expect(found).toEqual([]);
  expect(RUST["../../src-tauri/src/lib.rs"]).toMatch(/#\[cfg\(debug_assertions\)\]\s*mod ritual;/);
});

it("a release has neither its commands nor its permissions", () => {
  expect(buildRs).toMatch(/let beta = std::env::var\("PROFILE"\)\.is_ok_and\(\|p\| p == "debug"\);/);
  expect(buildRs).toContain("BETA_COMMANDS.iter().filter(|_| beta)");
  // Left by a debug build in the same folder: their names went into the program.
  expect(buildRs).toMatch(/if !beta \{\s*for command in BETA_COMMANDS \{[\s\S]*?remove_file/);
  expect(buildRs).toContain('if beta { "./capabilities*/**/*" } else { "./capabilities/**/*" }');
  expect(Object.values(CAPS).filter((c) => /ritual/i.test(c))).toEqual([]);
  expect(JSON.stringify(tauriConf)).not.toMatch(/ritual|capabilities-beta/i);
});

it("the release script looks into the program itself, and stops", () => {
  expect(release).toMatch(/ritual_download/);
  expect(release.indexOf("ritual_download")).toBeGreaterThan(release.indexOf("'tauri', 'build'"));
  expect(release.indexOf("ritual_download")).toBeLessThan(release.indexOf("latest.json'"));
});
