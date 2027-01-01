import { beforeEach, describe, expect, it, vi } from "vitest";
import { MOD_DATA_KEY } from "./storage-room";
import { addTab, emptyArchive, loadArchive, saveArchive, STORAGE_KEY } from "./wealth/history";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(async () => {}) }));
vi.mock("@tauri-apps/api/event", () => ({ emit: vi.fn(async () => {}), listen: vi.fn(async () => () => {}) }));

/** As the WebView: refuses what passes its limit, keys included, and leaves what was there. */
function storage(limit = 5 * 1024 * 1024) {
  const kept = new Map<string, string>();
  const size = (without: string) => [...kept].reduce((n, [k, v]) => (k === without ? n : n + k.length + v.length), 0);
  return {
    getItem: (k: string) => kept.get(k) ?? null,
    removeItem: (k: string) => void kept.delete(k),
    setItem: (k: string, v: string) => {
      if (size(k) + k.length + v.length > limit) throw new DOMException("exceeded the quota", "QuotaExceededError");
      kept.set(k, v);
    },
  };
}

describe("the room of the WebView's storage", () => {
  beforeEach(() => vi.resetModules());

  it("a Wealth history is saved even when the downloaded mod data left no room", () => {
    const store = storage();
    store.setItem(MOD_DATA_KEY, "x".repeat(3_600_000));
    const { archive } = addTab(emptyArchive(), "y".repeat(1_900_000), "Standard");
    expect(saveArchive(store, archive).tabs).toHaveLength(1);
    expect(store.getItem(STORAGE_KEY)!.length).toBeGreaterThan(1_900_000);
    expect(loadArchive(store).tabs).toHaveLength(1);
    // With room, nothing goes.
    const small = storage();
    small.setItem(MOD_DATA_KEY, "x");
    saveArchive(small, archive);
    expect(small.getItem(MOD_DATA_KEY)).toBe("x");
    // Too large by itself: still refused, and said.
    expect(() => saveArchive(storage(1000), archive)).toThrow("quota");
  });

  async function start(saved: unknown) {
    const store = storage(50_000_000);
    store.setItem(MOD_DATA_KEY, typeof saved === "string" ? saved : JSON.stringify(saved));
    vi.stubGlobal("localStorage", store);
    const { modData } = await import("./mod-data");
    vi.unstubAllGlobals();
    return { store, modData };
  }

  it("mod data older than this version's is no longer kept nor read at each start; a newer one is", async () => {
    const { default: bundled } = await import("./data/mod-data.json");
    const old = await start({ ...bundled, generatedAt: "2020-01-01T00:00:00.000Z" });
    expect([old.store.getItem(MOD_DATA_KEY), old.modData.generatedAt]).toEqual([null, bundled.generatedAt]);
    vi.resetModules();
    const newer = await start({ ...bundled, generatedAt: "2100-01-01T00:00:00.000Z" });
    expect(newer.store.getItem(MOD_DATA_KEY)).not.toBeNull();
    expect(newer.modData.generatedAt).toBe("2100-01-01T00:00:00.000Z");
    vi.resetModules();
    expect((await start("{damaged")).store.getItem(MOD_DATA_KEY)).toBeNull();
  });
});
