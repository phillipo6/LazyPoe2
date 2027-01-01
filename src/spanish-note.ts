// The developer's note about the Spanish version: opened by a switch to Spanish in the options,
// never by a start with Spanish already chosen.
import { ref } from "vue";
import type { LanguageSetting } from "./i18n";

export const spanishNoteOpen = ref(false);
/** During the first setup: nothing over it, and no donation button. */
export const spanishNoteHeld = ref(false);

/** To call once the user's choice in the language menu is saved. */
export function languageSwitched(before: LanguageSetting, after: LanguageSetting) {
  spanishNoteOpen.value = !spanishNoteHeld.value && after === "es" && before !== "es";
}
