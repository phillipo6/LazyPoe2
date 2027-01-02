// All the overlay has of the Ritual's prices while the option is off. What reads, prices and draws
// them (show.ts) is loaded, and poe.ninja asked for its uniques, once the user chose it and its pictures are there.
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type { Settings } from "../settings";
import type { Status } from "./ritual";

/** Ready before the first press: at the start, and once the pictures are there. */
export async function prepareRitual(settings: () => Settings | null): Promise<UnlistenFn> {
  const ready = async (status: Status) => {
    if (!status.on || !status.set || status.job?.running) return;
    const { quotesOf } = await import("./show");
    await quotesOf(settings()?.prices?.league ?? "");
  };
  const unlisten = await listen<Status>("ritual-status", ({ payload }) => void ready(payload).catch(() => {}));
  void invoke<Status>("ritual_status").then(ready).catch(() => {});
  return unlisten;
}
