// @vitest-environment view
// Travel to a seller's hideout came back at the user's request (0.3.35 had removed it), within limits
// that nothing may loosen: off by default, its warning accepted first, one click = one request,
// nothing automatic, the login only for www.pathofexile.com and never in a log or a file. What Rust
// itself does (answers, addresses, backups) is tested in trade.rs, trade_session.rs and backup.rs.

import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Component } from "vue";
import buildRs from "../src-tauri/build.rs?raw";
import { click, createViewApp, ViewNode } from "./components/view-nodes";
import { ES } from "./i18n-es";
import { PENDING_TRANSLATION } from "./i18n-pending";
import { KO } from "./i18n-ko";
import { ZH_HANT } from "./i18n-zh-Hant";
import { RU } from "./i18n-ru";
import frenchSource from "./i18n.ts?raw";
import { dictionaryKeys } from "./i18n-keys";
import { exchangeOffers } from "./item/market";
import { isOwnAccount, toListing } from "./item/trade-listing";

const calls = vi.hoisted(() => {
  vi.stubGlobal("window", { addEventListener() {} });
  vi.stubGlobal("localStorage", { getItem: () => null, setItem() {} });
  return { invoke: vi.fn(), openUrl: vi.fn() };
});
vi.mock("@tauri-apps/api/core", () => ({ invoke: calls.invoke }));
vi.mock("@tauri-apps/api/event", () => ({ listen: async () => () => {} }));
vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl: calls.openUrl }));

type Files = Record<string, string>;
const UI = import.meta.glob(["./**/*.vue", "./**/*.ts", "!./**/*.test.ts", "!./i18n*.ts", "!./whats-new.ts"], { query: "?raw", import: "default", eager: true }) as Files;
const RUST = import.meta.glob("../src-tauri/src/**/*.rs", { query: "?raw", import: "default", eager: true }) as Files;
const CAPABILITIES = import.meta.glob("../src-tauri/capabilities/*.json", { query: "?raw", import: "default", eager: true }) as Files;

/** What the code does: without the comments, nor Rust's own tests. */
const code = (source: string) => source.split("#[cfg(test)]\nmod ")[0]!.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
const strip = (files: Files) => Object.fromEntries(Object.entries(files).map(([file, source]) => [file.replace("../src-tauri/src/", "").replace("../src-tauri/", "").replace("./", ""), code(source.replace(/\r/g, ""))]));
const ui = strip(UI);
const rust = strip(RUST);
const capabilities = strip(CAPABILITIES);
/** "file: match" for each match. */
const found = (files: Files, pattern: RegExp) => Object.entries(files).flatMap(([file, source]) => [...source.matchAll(pattern)].map((m) => `${file}: ${m[1] ?? m[0]}`)).sort();
const filesWith = (files: Files, pattern: RegExp) => Object.keys(files).filter((file) => pattern.test(files[file]!)).sort();

describe("the code keeps the limits", () => {
  it("reads both sides of the app", () => {
    expect(Object.keys(ui).length).toBeGreaterThan(80);
    expect(Object.keys(rust).length).toBeGreaterThan(20);
    expect(Object.keys(capabilities)).toHaveLength(4);
  });

  it("one place sends a travel, and only the click of the house button reaches it", () => {
    expect(found(rust, /\{API\}\/(\w+)/g).filter((f) => f.startsWith("trade.rs"))).toEqual(["exchange", "fetch", "search", "whisper"].map((e) => `trade.rs: ${e}`));
    expect(found(rust, /(\w*) ?travel_request\(/g)).toEqual(["trade.rs: ", "trade.rs: fn"]);
    expect(filesWith(rust, /\btrade_travel\b/)).toEqual(["lib.rs", "trade.rs"]);
    expect(found(ui, /["']trade_travel["']/g)).toEqual(['travel.ts: "trade_travel"']);
    expect(filesWith(ui, /\btravelTo\(/)).toEqual(["components/TravelButton.vue", "travel.ts"]);
    // Its function is only given to the click.
    const button = ui["components/TravelButton.vue"]!.replace(/^import .*$/gm, "");
    expect(button.match(/\btravel\b/g)).toHaveLength(2);
    expect(button).toContain("async function travel()");
    expect(button).toContain('@click="travel"');
  });

  it("no timer, no loop, no retry around it", () => {
    for (const file of ["travel.ts", "components/TravelButton.vue"]) expect(ui[file], file).not.toMatch(/setTimeout|setInterval|onMounted|watch\(|watchEffect|\bwhile\b|\bfor \(|retry/);
    const command = rust["trade.rs"]!.slice(rust["trade.rs"]!.indexOf("pub async fn trade_travel")).split("\n}\n")[0]!;
    expect(command.match(/\bask\(/g)).toHaveLength(1);
    expect(command).not.toMatch(/\b(?:loop|while|for)\b|sleep|spawn/);
    expect(rust["trade.rs"]).toMatch(/fn login_client[\s\S]*?https_only\(true\)[\s\S]*?Policy::none\(\)[\s\S]*?retry::never\(\)/);
  });

  it("only the main window turns it on or takes the login", () => {
    const can = (file: string) => (JSON.parse(CAPABILITIES[`../src-tauri/capabilities/${file}.json`]!).permissions as unknown[]).filter((p) => typeof p === "string" && /travel/.test(p));
    expect(can("overlay")).toEqual(["allow-trade-travel", "allow-travel-status", "allow-travel-login-again"]);
    expect(can("labels")).toEqual([]);
    expect(can("notes")).toEqual([]);
    expect(can("main")).toEqual(["allow-trade-travel", "allow-travel-status", "allow-travel-login-again", "allow-travel-turn-on", "allow-travel-turn-off", "allow-travel-sign-in", "allow-travel-sign-out"]);
    expect(code(buildRs)).toContain('"travel_turn_on"');
    // The acceptance is written in one place, from the ticked box.
    expect(found(rust, /travel_accepted = (?!=)([^;]+);/g)).toEqual([
      "backup.rs: current.travel_accepted", "settings.rs: 0", "settings.rs: settings.travel_accepted", "trade_session.rs: 0", "trade_session.rs: 0", "trade_session.rs: NOTICE",
    ]);
    // Nor does a file or a window say that a login may be used.
    expect(found(rust, /trade_login = (?!=)([^;]+);/g)).toEqual([
      "backup.rs: current.trade_login", "settings.rs: settings.trade_login", "trade_session.rs: 0", "trade_session.rs: LOGIN_NOTICE", "trade_session.rs: LOGIN_NOTICE",
    ]);
  });

  it("the login goes to www.pathofexile.com only, under the app's own name", () => {
    expect(filesWith(rust, /POESESSID|\bCOOKIE\b|["']cookie["']/i)).toEqual(["trade.rs", "trade_session.rs"]);
    expect(rust["trade.rs"]!.match(/POESESSID=/g)).toHaveLength(1);
    expect(rust["trade.rs"]).toMatch(/fn with_login[\s\S]*?scheme\(\) == "https" && r\.url\(\)\.host_str\(\) == Some\("www\.pathofexile\.com"\)/);
    // The Ritual's pictures (beta only) ask the public list of items there, without the login (line above).
    expect(new Set(found(rust, /https?:\/\/[^"\s/]*pathofexile\.com/g))).toEqual(new Set(["ritual/pictures.rs: https://www.pathofexile.com", "trade.rs: https://www.pathofexile.com"]));
    expect(found(rust, /Mozilla|AppleWebKit|Chrome\//g)).toEqual([]);
    expect(found(ui, /pathofexile\.com\/api[^"'`\s]*/g)).toEqual([]);
    // Searches, listings and offers: one way to send them, with the login only if it may be.
    expect(rust["trade.rs"]!.match(/with_login\(/g)).toHaveLength(3);
    expect(rust["trade.rs"]!.match(/trade_session::usable\(&app\)/g)).toHaveLength(3);
    // Only a search may try a stopped login again.
    expect(rust["trade.rs"]!.match(/usable_for_search\(&app\)/g)).toHaveLength(1);
    expect(found(rust, /\bsend\(&app, (?:login|trade_session)[^,]*, (Kind::\w+)/g)).toEqual(["Exchange", "Fetch", "Search"].map((k) => `trade.rs: Kind::${k}`));
  });

  it("the login and the ticket are in no log, no file but their own, and no answer to a window", () => {
    for (const file of ["trade.rs", "trade_session.rs"]) {
      const lines = [...rust[file]!.matchAll(/(?:log|debug)::line\((?:format!\()?(.*)/g)].map((m) => m[1]!);
      expect(lines.length).toBeGreaterThan(2);
      expect(lines.filter((line) => /\{(?:login|id|token|ticket|text|session|cookie|request|body)\b|",.*\b(?:login|id|token|ticket|text|session|cookie|request|body)\b/.test(line))).toEqual([]);
    }
    expect(filesWith(rust, /travel-login/)).toEqual(["trade_session.rs"]);
    expect(filesWith(rust, /trade_session::(?:usable|saved)/)).toEqual(["trade.rs"]);
    expect(rust["trade_session.rs"]).toMatch(/struct TravelStatus \{\s*pub on: bool,\s*pub login: bool,\s*pub state: LoginState,\s*pub doubt: bool,\s*\}/);
    for (const file of ["backup.rs", "diagnostics.rs"]) expect(rust[file], file).not.toMatch(/poesessid|travel-login|usable/i);
    expect(filesWith(ui, /debugLog\([^\n]*(?:hideoutToken|ticket|login)/)).toEqual([]);
  });

  it("the game's chat only gets /hideout, the player's own, /played, and the commands the player wrote", () => {
    expect(found(rust, /chat_command::send\(([^)]*)\)/g)).toEqual(['hotkeys.rs: "/hideout"', "hotkeys.rs: text", "played.rs: COMMAND"]);
    // The player's: the text saved in the settings, read when its key is pressed. No window can have one sent.
    expect(found(rust, /let Some\(text\) = (crate::chat_command::[^;{]*) else/g)).toEqual(["hotkeys.rs: crate::chat_command::own(&current.custom_commands, id)"]);
    expect(found(rust, /(Action::OwnCommand\(id\) =>)/g)).toEqual(["hotkeys.rs: Action::OwnCommand(id) =>"]);
    expect(code(rust["chat_command.rs"]!)).not.toContain("tauri::command");
    expect(rust["played.rs"]).toContain('const COMMAND: &str = "/played";');
    // "/hideout Name" would be somebody else's.
    expect(found(rust, /"(\/hideout[^"]*)"/g)).toEqual(["hotkeys.rs: /hideout"]);
  });
});

describe("the warning and its explanation", () => {
  it("say what was decided, in every language", async () => {
    const info = await import("./travel-info");
    expect(info.TRAVEL_WARNING).toBe("⚠ Use at your own risk. This button uses a part of the Path of Exile website that GGG has not documented for other apps. GGG's rules forbid reverse-engineering those parts and say that breaking the rules can get the accounts of the developer and of the users closed. LazyPoe2 can't protect you from that and can't be held responsible.");
    expect(info.TRAVEL_ACCEPT).toBe("I understand that my account could be sanctioned or banned, and I turn this on at my own risk.");
    // The login goes with the searches, travel on or off: said before it is saved, with its risk, in the
    // explanation and in the help.
    expect(info.LOGIN_USE).toContain("your price checks and searches go to www.pathofexile.com with your account");
    expect(info.LOGIN_USE).toContain("not faster ones");
    expect(info.LOGIN_RISK).toContain("GGG has not documented these searches, nor this use of your login, for other apps");
    expect(info.LOGIN_RISK).toContain("Sign out to search without an account.");
    expect(info.LOGIN_SECRET).toContain("Never share it, never post it.");
    expect(info.LOGIN_FACTS.join(" ")).toContain("with each of your price checks and searches");
    const options = ui["components/TravelSettings.vue"]!;
    for (const text of ["LOGIN_USE", "LOGIN_SECRET", "LOGIN_RISK"]) expect(options.indexOf(`t(${text})`), text).toBeGreaterThan(0);
    expect(options.indexOf("t(LOGIN_RISK)")).toBeLessThan(options.indexOf('class="sign-in"'));
    expect(ui["components/HelpPage.vue"]).toContain("your price checks and searches go with your account");
    expect(ui["components/HelpGuide.vue"]).toContain("turning travel off keeps that login for your searches");
    expect(rust["trade_session.rs"]).toContain(`const STOPPED: &str = "${info.LOGIN_STOPPED}";`);
    expect(rust["trade_session.rs"]).toContain(`const DENIED: &str = "${info.LOGIN_DENIED}";`);
    // Nobody knows why the site stopped knowing it: never said to have expired.
    for (const text of [info.LOGIN_STOPPED, info.LOGIN_DENIED, info.LOGIN_DOUBT, info.LOGIN_CHANGED]) expect(text).not.toMatch(/expired/i);
    // GGG's words, and a testimony that says it is one.
    expect(info.LOGIN_ENDS).toMatch(/^GGG says .*doesn't say how long one lasts\.$/);
    expect(info.LOGIN_LASTS).toContain("not a rule of GGG");
    const texts = [info.TRAVEL_WARNING, info.LOGIN_USE, info.LOGIN_RISK, info.LOGIN_SECRET, info.TRAVEL_ACCEPT, info.NAMED, info.SAFEST, ...info.HOW, ...info.MEANING, ...info.LOGIN_FACTS, ...info.SOURCES.flatMap((s) => [s.title, ...s.quotes])];
    const french = new Set(dictionaryKeys(frenchSource, "FR"));
    expect(texts.filter((text) => !french.has(text) || !ES[text] || !RU[text] || !KO[text] || !ZH_HANT[text])).toEqual([]);
    // More searches: only as measured, dated, and never promised.
    expect(info.LOGIN_USE).toContain("(measured on 27 December 2026; GGG can change this)");
    // Nothing that plays the risk down.
    expect(texts.filter((text) => /gr[ae]y area|tolerat|\bsafe\b|without (?:being )?ban|reddit|PoE Overlay|temporary/i.test(text))).toEqual([]);
  });

  it("every error of a travel has a version in each language", () => {
    const french = new Set(dictionaryKeys(frenchSource, "FR"));
    const errors = [
      ...[...rust["trade.rs"]!.matchAll(/const [A-Z_]+: &str = "([A-Z][^"]+\.)";/g)].map((m) => m[1]!),
      ...[...rust["trade_session.rs"]!.matchAll(/"([A-Z][^"{]+\.)"(?:;|\.into\(\)|\))/g)].map((m) => m[1]!).filter((text) => !/^Travel to hideout (?:turned|: the)|^Unused|^Trade login: /.test(text) && !text.startsWith("Travel to hideout: ")),
    ];
    expect(errors.length).toBeGreaterThanOrEqual(8);
    expect(errors.filter((text) => !PENDING_TRANSLATION.includes(text) && (!french.has(text) || !(text in ES) || !(text in RU) || !(text in KO) || !(text in ZH_HANT)))).toEqual([]);
  });

  it("links only to pages every window may open", async () => {
    const { API_REFERENCE_URL, SOURCES } = await import("./travel-info");
    for (const url of [API_REFERENCE_URL, ...SOURCES.map((s) => s.url)]) expect(url).toMatch(/^https:\/\/www\.pathofexile\.com\//);
    for (const file of ["main", "overlay"]) expect(CAPABILITIES[`../src-tauri/capabilities/${file}.json`]).toContain('"https://www.pathofexile.com/*"');
  });
});

describe("the views", () => {
  const TICKET = "ticket-of-the-trade-site";
  const answer = { id: "a", listing: { hideout_token: TICKET, price: { amount: 1, currency: "divine" }, account: { name: "Seller#1" } }, item: { typeLine: "Gold Ring" } };
  const listings = [toListing(answer, true), toListing({ ...answer, id: "b" }, true), toListing({ ...answer, id: "c" }, false)];
  const offers = exchangeOffers({ result: { a: { id: "a", listing: { hideout_token: TICKET, account: { name: "Seller#1" }, offers: [{ exchange: { currency: "exalted", amount: 5 }, item: { currency: "divine", amount: 1, stock: 2 } }] } } } });
  const sent = (command: string) => calls.invoke.mock.calls.filter(([c]) => c === command).map(([, args]) => args);
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
  let answerTravel: () => Promise<unknown>;

  beforeEach(async () => {
    vi.resetModules();
    calls.invoke.mockReset();
    calls.openUrl.mockReset();
    answerTravel = async () => undefined;
  });

  /** A list of offers, with travel as the app says it is. */
  async function open(view: "TradeListings" | "ExchangeOffers" | "TravelSettings", status: { on: boolean; login: boolean; state?: string; doubt?: boolean }) {
    let now = status;
    calls.invoke.mockImplementation(async (command: string) => {
      if (command === "travel_status") return status;
      if (command === "trade_travel") return answerTravel();
      // As trade_session.rs answers: two choices, but no travel without a login once signed out.
      if (command === "travel_turn_on") return (now = { ...now, on: true });
      if (command === "travel_sign_in") return (now = { ...now, login: true });
      if (command === "travel_sign_out") return (now = { on: false, login: false });
      if (command === "travel_turn_off") return (now = { ...now, on: false });
    });
    const component = (view === "TradeListings" ? await import("./components/TradeListings.vue") : view === "ExchangeOffers" ? await import("./components/ExchangeOffers.vue") : await import("./components/TravelSettings.vue")).default as Component;
    const root = new ViewNode("root");
    const errors: string[] = [];
    const props = view === "TradeListings" ? { listings, league: "Standard", query: () => ({}) } : view === "ExchangeOffers" ? { offers } : {};
    const app = createViewApp(component, { ...props, onError: (text: string) => errors.push(text) });
    app.mount(root);
    await flush();
    return { root, errors, houses: () => root.all("button", "hideout"), close: () => app.unmount() };
  }

  it.each([["TradeListings", false], ["ExchangeOffers", false], ["TradeListings", true], ["ExchangeOffers", true]] as const)("%s: no button, no risk line while it is off (login saved: %s)", async (view, login) => {
    const { root, houses } = await open(view, { on: false, login });
    expect(houses()).toHaveLength(0);
    expect(root.text).not.toMatch(/hideout|More information/);
    expect(calls.invoke.mock.calls.map(([c]) => c)).toEqual(["travel_status"]);
  });

  it.each([["TradeListings", 2], ["ExchangeOffers", 1]] as const)("%s: opening sends nothing, one click sends one request", async (view, buttons) => {
    let done = () => {};
    answerTravel = () => new Promise<void>((resolve) => (done = resolve));
    const { root, errors, houses } = await open(view, { on: true, login: true });
    expect(houses()).toHaveLength(buttons);
    expect(root.text).toContain("at your own risk");
    expect(root.text).toContain("More information about this");
    await flush();
    expect(sent("trade_travel")).toEqual([]);

    const [first, second] = houses();
    await click(first!);
    // Twice on the same one, or on another, while the first waits: nothing more.
    await click(first!);
    if (second) { expect(houses()[0]!.props.disabled).toBe(true); await click(second); }
    expect(sent("trade_travel")).toEqual([{ token: TICKET }]);
    done();
    await flush();
    expect(sent("trade_travel")).toHaveLength(1);
    expect(sent("hide_overlay")).toHaveLength(1);
    expect(errors).toEqual([]);
  });

  it.each([
    ["wait:42", "The trade site asks to wait: nothing more is sent for 42 s."],
    ["The trade site refused your login.", "The trade site refused your login."],
  ])("%s: said once, never sent again by itself", async (error, shown) => {
    vi.useFakeTimers({ toFake: ["setInterval", "Date"] });
    answerTravel = async () => { throw error; };
    const { errors, houses } = await open("TradeListings", { on: true, login: true });
    await click(houses()[0]!);
    await flush();
    vi.advanceTimersByTime(3_600_000);
    await flush();
    vi.useRealTimers();
    expect(errors).toEqual([shown]);
    expect(sent("trade_travel")).toHaveLength(1);
    expect(sent("hide_overlay")).toEqual([]);
    expect(houses()).toHaveLength(2);
  });

  it.each([
    [{ on: false, login: false }, "Searches: without an account."],
    [{ on: true, login: false }, "Searches: without an account."],
    [{ on: false, login: true, state: "unknown" }, "Searches: with your account."],
    [{ on: false, login: true, state: "recognised" }, "Searches: with your account, recognised by the trade site."],
    [{ on: false, login: true, state: "refused" }, "The trade site doesn't recognise your saved login at the moment: searches go without your account. LazyPoe2 keeps it, and tries it again later."],
    [{ on: true, login: true, state: "unknown" }, "Searches: with your account."],
    [{ on: true, login: true, state: "recognised" }, "Searches: with your account, recognised by the trade site."],
    [{ on: true, login: true, state: "ignored" }, "The trade site doesn't recognise your saved login at the moment: searches go without your account. LazyPoe2 keeps it, and tries it again later."],
    [{ on: true, login: true, state: "refused" }, "The trade site doesn't recognise your saved login at the moment: searches go without your account. LazyPoe2 keeps it, and tries it again later."],
  ])("the options say how the searches go: %o", async (status, shown) => {
    const { root } = await open("TravelSettings", status);
    expect(root.all("p").filter((p) => String(p.props.class ?? "").includes("searches-state")).map((p) => p.text)).toEqual([shown]);
    expect(calls.invoke.mock.calls.map(([c]) => c)).toEqual(["travel_status"]);
  });

  it("the options try the saved login again without asking for it, and send nothing", async () => {
    const { root } = await open("TravelSettings", { on: false, login: true, state: "ignored" });
    await click(root.all("button", "login-again")[0]!);
    await flush();
    expect(sent("travel_login_again")).toHaveLength(1);
    expect(root.text).toContain("Your next search will try this login again.");
    expect(calls.invoke.mock.calls.map(([c]) => c).filter((c) => /trade_|sign/.test(c))).toEqual([]);
  });

  it.each([
    [{ on: false, login: false, state: "unknown", doubt: false }, null, 0],
    [{ on: false, login: true, state: "recognised", doubt: false }, null, 0],
    [{ on: false, login: true, state: "recognised", doubt: true }, "Your login is still used", 0],
    [{ on: false, login: true, state: "ignored", doubt: false }, "LazyPoe2 keeps it, and tries it again later.", 1],
    [{ on: false, login: true, state: "refused", doubt: false }, "LazyPoe2 keeps it, and tries it again later.", 1],
  ])("with the prices: quiet while in doubt, a button once stopped: %o", async (status, shown, buttons) => {
    calls.invoke.mockImplementation(async () => status);
    const note = (await import("./components/LoginNote.vue")).default as Component;
    const root = new ViewNode("root");
    const again = vi.fn();
    createViewApp(note, { busy: false, onAgain: again }).mount(root);
    await flush();
    if (shown) expect(root.text).toContain(shown);
    else expect(root.text.trim()).toBe("");
    const button = root.all("button", "login-again");
    expect(button).toHaveLength(buttons);
    if (!buttons) return;
    await click(button[0]!);
    await flush();
    expect(sent("travel_login_again")).toHaveLength(1);
    // The search itself is the one of the view, once.
    expect(again).toHaveBeenCalledTimes(1);
  });

  it("without a login, the click only says where to add it", async () => {
    const { errors, houses } = await open("TradeListings", { on: true, login: false });
    await click(houses()[0]!);
    await flush();
    expect(errors).toEqual(["To travel to hideouts from here, add your pathofexile.com login in Options → Price check."]);
    expect(sent("trade_travel")).toEqual([]);
  });

  it("the options show the whole warning first, and turn it on only once the box is ticked", async () => {
    const { TRAVEL_ACCEPT, TRAVEL_WARNING } = await import("./travel-info");
    const { root } = await open("TravelSettings", { on: false, login: false });
    expect(root.text).toContain(TRAVEL_WARNING);
    expect(root.text).toContain(TRAVEL_ACCEPT);
    // The login is a choice of its own: its field is there, travel on or off.
    expect(root.all("input", "secret")).toHaveLength(1);
    const turnOn = root.all("button", "turn-on")[0]!;
    expect(turnOn.props.disabled).toBe(true);
    const box = root.all("label", "accept")[0]!.all("input")[0]! as ViewNode & { checked?: boolean };
    box.checked = true;
    box.listeners.change!({});
    await flush();
    expect(turnOn.props.disabled).toBe(false);
    await click(turnOn);
    await flush();
    expect(sent("travel_turn_on")).toEqual([{ accepted: true }]);
    // On: the warning stays, and it can be turned off again.
    expect(root.text).toContain(TRAVEL_WARNING);
    expect(root.all("input", "secret")).toHaveLength(1);
    await click(root.all("button", "turn-off")[0]!);
    await flush();
    expect(sent("travel_turn_off")).toHaveLength(1);
    expect(root.all("input", "secret")).toHaveLength(1);
    expect(root.all("button", "turn-on")[0]!.props.disabled).toBe(true);
  });

  it("a login without travel, then travel, turned off again: the login stays; Sign out ends both", async () => {
    const { root } = await open("TravelSettings", { on: false, login: false });
    const line = () => root.all("p", "searches-state")[0]!.text;
    const field = root.all("input", "secret")[0]! as ViewNode & { _assign?: unknown };
    field.value = "0123456789abcdef0123456789abcdef";
    field.listeners.input!({ target: field });
    await flush();
    await click(root.all("button", "sign-in")[0]!);
    await flush();
    expect(sent("travel_sign_in")).toHaveLength(1);
    expect(line()).toBe("Searches: with your account.");
    expect(root.all("button", "turn-on")).toHaveLength(1);
    // Never shown again.
    expect(root.all("input", "secret")[0]!.props.value).toBe("******");

    const box = root.all("label", "accept")[0]!.all("input")[0]! as ViewNode & { checked?: boolean };
    box.checked = true;
    box.listeners.change!({});
    await flush();
    await click(root.all("button", "turn-on")[0]!);
    await flush();
    await click(root.all("button", "turn-off")[0]!);
    await flush();
    expect(line()).toBe("Searches: with your account.");
    expect(root.text).toContain("A saved login stays, for your searches.");
    expect(sent("travel_sign_out")).toEqual([]);

    await click(root.all("button", "sign-out")[0]!);
    await flush();
    expect(line()).toBe("Searches: without an account.");
    expect(root.all("button", "turn-on")).toHaveLength(1);
  });

  it("turned off, a click still on its way sends nothing, and Rust refuses it too", async () => {
    await open("TradeListings", { on: false, login: true });
    const { travelTo } = await import("./travel");
    expect(await travelTo(TICKET, () => {})).toBe(false);
    expect(sent("trade_travel")).toEqual([]);
    expect(rust["trade.rs"]).toContain("travel_login(trade_session::on(&app), || trade_session::usable(&app)).ok_or(NO_LOGIN)?");
  });

  it("“More information about this” gives the exact quotes and opens the official pages", async () => {
    const { API_REFERENCE_URL, LOGIN_ENDS_URL, LOGIN_LASTS_URL, SOURCES } = await import("./travel-info");
    const { root } = await open("TravelSettings", { on: false, login: false });
    expect(root.text).not.toContain(SOURCES[0]!.quotes[0]!);
    await click(root.all("button", "more")[0]!);
    for (const quote of SOURCES.flatMap((s) => s.quotes)) expect(root.text).toContain(`“${quote}”`);
    for (const link of root.all("button", "link")) await click(link);
    expect(calls.openUrl.mock.calls.map(([url]) => url)).toEqual([LOGIN_ENDS_URL, LOGIN_LASTS_URL, ...SOURCES.map((s) => s.url), API_REFERENCE_URL]);
  });

  it("the account name typed by hand still hides the player's own listings, with or without its number", () => {
    for (const own of ["Me#1234", " me#1234 ", "Me", "ME"]) expect(isOwnAccount("Me#1234", own), own).toBe(true);
    for (const own of ["Me#9999", "Other", "M", "", "  ", undefined]) expect(isOwnAccount("Me#1234", own), String(own)).toBe(false);
  });
});
