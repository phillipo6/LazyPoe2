// The WebView keeps a little over 5 million characters for the whole app (localStorage), and the
// downloaded mod data takes most of them. It can be downloaded again: it makes room for what can't.

/** Mod data newer than the copy built into this version (mod-data.ts). */
export const MOD_DATA_KEY = "lazypoe2.modData";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Saves the user's own data, in the place of the downloaded mod data when there is no room left. */
export function setOwnItem(storage: Store, key: string, text: string): void {
  try {
    storage.setItem(key, text);
  } catch (e) {
    if (storage.getItem(MOD_DATA_KEY) === null) throw e;
    storage.removeItem(MOD_DATA_KEY);
    storage.setItem(key, text);
  }
}
