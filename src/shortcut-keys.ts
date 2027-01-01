// Choosing the key of a shortcut, in the options and in the first setup: the same recording, the same key
// refused when LazyPoe2 already uses it, the same warnings.
import type { Ref } from "vue";
import { t } from "./i18n";
import { pressedToSend, SENDING_KEY } from "./chat-commands";
import { useKeyRecorder } from "./key-recorder";
import { saveSettings, type Binding, type Settings, type ShortcutId } from "./settings";
import { bindingOf, keyOwner, reservedKeyWarning, ROWS, SLOTS, type Slot } from "./shortcuts";

export function useShortcutKeys(settings: Ref<Settings | null>) {
  const recorder = useKeyRecorder<ShortcutId>({ hold: (id) => ROWS.find((r) => r.id === id)!.hold, save: setBinding });
  const { message } = recorder;

  async function setBinding(id: ShortcutId, slot: Slot, binding: Binding) {
    if (!settings.value) return;
    const row = ROWS.find((r) => r.id === id)!;
    const owner = row.hold ? null : keyOwner(settings.value, binding, id, slot);
    if (owner) {
      message.value = t('"{key}" is already used by "{name}".', { key: binding.label, name: owner });
      return;
    }
    if (id === "hideout" && pressedToSend(binding)) {
      message.value = t(SENDING_KEY, { key: binding.label });
      return;
    }
    settings.value = await saveSettings(slot === "main" ? { shortcuts: { [id]: binding } } : { altShortcuts: { [id]: binding } });
    message.value = binding.code
      ? t("Saved: {name} = {key}", { name: t(row.name), key: binding.label })
      : t("{name}: no shortcut.", { name: t(row.name) });
    recorder.stop();
  }

  /**
   * Warns under a shortcut that will get in the way: one of Windows' own shortcuts (Ctrl + V…),
   * the game's item copy, or (crafting shortcuts) a key without Ctrl, Alt or Shift, which the game
   * and other tools stop getting while the game is in front.
   */
  function keyWarning(id: ShortcutId): string {
    return [...new Set(SLOTS.map((slot) => slotWarning(id, bindingOf(settings.value, id, slot))).filter(Boolean))].join(" ");
  }

  function slotWarning(id: ShortcutId, b: Binding): string {
    const row = ROWS.find((r) => r.id === id);
    if (!row || row.hold || !b?.code || b.code.startsWith("Mouse")) return "";
    const reserved = reservedKeyWarning(b);
    if (reserved) return reserved;
    if (!["modCheck", "modCheckSticky", "tradeSearch", "tradeSite", "compare"].includes(id)) return "";
    if (b.modifiers.length) return "";
    const known = b.code === "F5" ? t(" Exiled Exchange uses F5 to go to your hideout.") : "";
    return t(
      "While the game is in front, {key} is kept for this shortcut: the game and other tools (Exiled Exchange…) no longer receive it. GGG's rules allow one action in the game per key press, and this one already copies the item. Add Ctrl, Alt or Shift to avoid that.{known}",
      { key: b.label, known },
    );
  }

  return { ...recorder, setBinding, keyWarning };
}
