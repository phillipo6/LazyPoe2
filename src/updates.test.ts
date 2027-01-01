import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { check } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";

const settings = vi.hoisted(() => ({ checkUpdates: true, lastUpdateCheck: 0 }));
vi.mock("@tauri-apps/plugin-updater", () => ({ check: vi.fn() }));
vi.mock("@tauri-apps/plugin-process", () => ({ relaunch: vi.fn() }));
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(async () => undefined) }));
vi.mock("./debug", () => ({ debugLog: vi.fn() }));
vi.mock("./settings", () => ({
  getSettings: async () => ({ ...settings }),
  saveSettings: async (changes: object) => Object.assign(settings, changes),
}));

const HOUR = 60 * 60 * 1000;
const START = Date.parse("2027-01-01T08:00:00Z");
const found = (version: string) => ({ version, downloadAndInstall: vi.fn(() => new Promise<void>(() => {})) });
let updates: typeof import("./updates");
let stop: () => void;
const wait = (hours: number) => vi.advanceTimersByTimeAsync(hours * HOUR);
/** Asleep: the clock goes on, no timer runs. */
const sleep = (hours: number) => vi.setSystemTime(Date.now() + hours * HOUR);

beforeEach(async () => {
  vi.useFakeTimers({ now: START });
  vi.resetModules();
  vi.mocked(check).mockReset().mockResolvedValue(null);
  vi.mocked(relaunch).mockReset();
  Object.assign(settings, { checkUpdates: true, lastUpdateCheck: 0 });
  updates = await import("./updates");
});
afterEach(() => { stop?.(); vi.useRealTimers(); });
const open = async () => { stop = updates.followUpdates(); await vi.advanceTimersByTimeAsync(0); };

it("checks at startup, then once a day while it stays open", async () => {
  await open();
  expect(check).toHaveBeenCalledTimes(1);
  await wait(23.5);
  expect(check).toHaveBeenCalledTimes(1);
  await wait(1);
  expect(check).toHaveBeenCalledTimes(2);
  await wait(24 * 5);
  expect(check).toHaveBeenCalledTimes(7);
});

it("only tells: nothing is downloaded, installed nor restarted by itself", async () => {
  await open();
  const update = found("9.9.9");
  vi.mocked(check).mockResolvedValue(update as never);
  await wait(49);
  expect(updates.updateState.available?.version).toBe("9.9.9");
  expect(update.downloadAndInstall).not.toHaveBeenCalled();
  expect(relaunch).not.toHaveBeenCalled();
});

it("a last check less than a day old, at startup: waits for the rest of the day", async () => {
  settings.lastUpdateCheck = START / 1000 - 20 * 3600;
  await open();
  expect(check).not.toHaveBeenCalled();
  await wait(4.5);
  expect(check).toHaveBeenCalledTimes(1);
});

it("after a night asleep: once, a little after the computer wakes, not at that very moment", async () => {
  await open();
  await wait(2);
  sleep(30);
  await wait(0.25);
  expect(check).toHaveBeenCalledTimes(1);
  await wait(0.3);
  expect(check).toHaveBeenCalledTimes(2);
  await wait(23);
  expect(check).toHaveBeenCalledTimes(2);
});

it("offline: silent, and no more than one try every six hours", async () => {
  await open();
  vi.mocked(check).mockClear().mockRejectedValue(new Error("offline"));
  await wait(24.5);
  expect(check).toHaveBeenCalledTimes(1);
  expect(updates.updateState.message).toBe("");
  expect(updates.updateState.available).toBeNull();
  await wait(5);
  expect(check).toHaveBeenCalledTimes(1);
  await wait(1);
  expect(check).toHaveBeenCalledTimes(2);
  // Back online: the day starts again from the check that worked.
  vi.mocked(check).mockResolvedValue(null);
  await wait(6.5);
  expect(check).toHaveBeenCalledTimes(3);
  await wait(22);
  expect(check).toHaveBeenCalledTimes(3);
});

it("a check that fails keeps the update already found", async () => {
  vi.mocked(check).mockResolvedValue(found("9.9.9") as never);
  await open();
  vi.mocked(check).mockRejectedValue(new Error("offline"));
  await wait(25);
  expect(updates.updateState.available?.version).toBe("9.9.9");
});

it("a check by hand meanwhile starts the day again", async () => {
  await open();
  await wait(20);
  await updates.checkForUpdate(true);
  expect(check).toHaveBeenCalledTimes(2);
  await wait(23);
  expect(check).toHaveBeenCalledTimes(2);
  await wait(1.5);
  expect(check).toHaveBeenCalledTimes(3);
});

it("turned off: never by itself, and again from when it is turned on", async () => {
  settings.checkUpdates = false;
  await open();
  await wait(72);
  expect(check).not.toHaveBeenCalled();
  settings.checkUpdates = true;
  await wait(0.5);
  expect(check).toHaveBeenCalledTimes(1);
});

it("an update being installed is left alone, even when its size isn't known", async () => {
  const update = found("9.9.9");
  vi.mocked(check).mockResolvedValue(update as never);
  await open();
  void updates.installUpdate();
  void updates.installUpdate();
  updates.updateState.progress = null;
  await wait(72);
  await updates.checkForUpdate(true);
  expect(check).toHaveBeenCalledTimes(1);
  expect(update.downloadAndInstall).toHaveBeenCalledTimes(1);
});

it("the clock set back: checks rather than waits for a date in the future", async () => {
  settings.lastUpdateCheck = START / 1000 + 90 * 24 * 3600;
  await open();
  expect(check).toHaveBeenCalledTimes(1);
});

it("closed: no more checks", async () => {
  await open();
  stop();
  await wait(72);
  expect(check).toHaveBeenCalledTimes(1);
});
