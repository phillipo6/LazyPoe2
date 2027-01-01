<script setup lang="ts">
// The first setup, in the main window: a few choices already made, each one saved as it is changed, so nothing
// is lost when it is left half way (first-setup.ts). The same controls as the options, in fewer words.
import { computed, nextTick, ref, watch } from "vue";
import { isBetaLanguage, language, languageFailed, languageReady, LANGUAGES, t, type Language } from "../i18n";
import { NO_BINDING, saveSettings, type Settings, type ShortcutId, type PriceView } from "../settings";
import { bindingOf, ROWS, SLOTS } from "../shortcuts";
import { useShortcutKeys } from "../shortcut-keys";
import { devBuild, useAutostart } from "../autostart";
import { STEPS, type SetupPlace } from "../first-setup";
import BetaLanguageNote from "./BetaLanguageNote.vue";
import KeySlot from "./KeySlot.vue";
import KeyText from "./KeyText.vue";
import LanguageFlag from "./LanguageFlag.vue";
import ViewPicture from "./ViewPicture.vue";

/** `again`: opened from the options. */
const props = defineProps<{ settings: Settings; again: boolean }>();
const emit = defineEmits<{ saved: [settings: Settings]; end: [] }>();
const place = defineModel<SetupPlace>("place", { required: true });

const step = computed(() => (place.value === "glance" ? -1 : place.value.step));
/** One step, opened from the settings at a glance. */
const alone = computed(() => place.value !== "glance" && !!place.value.alone);
/** A new player's setup starts at the first step: there is nothing of theirs to show before it. */
const hasGlance = computed(() => props.again || !props.settings.newPlayer);

const current = computed<Settings | null>({ get: () => props.settings, set: (saved) => saved && emit("saved", saved) });
const failed = ref(false);
async function save(change: Parameters<typeof saveSettings>[0]) {
  failed.value = false;
  try {
    current.value = await saveSettings(change);
  } catch {
    failed.value = true;
  }
}

const languages = Object.keys(LANGUAGES) as Language[];
const chosenLanguage = computed(() => (props.settings.language === "auto" ? language.value : props.settings.language));

const KEYS: { id: ShortcutId; help: string }[] = [
  { id: "tradeSearch", help: "What sellers ask for an item like yours." },
  { id: "modCheck", help: "Its modifiers, and how good each one is." },
  { id: "tradeSite", help: "Opens the item's search in your browser." },
  { id: "closeOverlay", help: "Closes what LazyPoe2 shows over the game." },
];
const { message, isRecording, toggle, stop, setBinding, keyWarning } = useShortcutKeys(current);
/** The shortcut the message is about. */
const touched = ref<ShortcutId | null>(null);
function record(id: ShortcutId) {
  touched.value = id;
  toggle(id, "main");
}
const nameOf = (id: ShortcutId) => ROWS.find((row) => row.id === id)!.name;
/** The key to show: the main one, or the alternate one when it is the only one. */
const keyOf = (id: ShortcutId) => SLOTS.map((slot) => bindingOf(props.settings, id, slot)).find((b) => b.code) ?? NO_BINDING;
const label = (id: ShortcutId) => (keyOf(id).code ? keyOf(id).label : t("None"));

const VIEWS: { id: PriceView; name: string; help: string }[] = [
  { id: "simple", name: "Simple", help: "One suggested price and the cheapest listings." },
  { id: "full", name: "Full", help: "Every filter and option, and the listings beside them." },
];

const press = computed(() => {
  const price = !!keyOf("tradeSearch").code;
  const mod = !!keyOf("modCheck").code;
  if (price && mod) return "Press {price} to see its price, or {mod} to see its modifiers.";
  return price ? "Press {price} to see its price." : "Press {mod} to see its modifiers.";
});
const keep = computed(() => (keyOf("keepOpen").code ? "Move the mouse away to close the overlay. Hold {keep} to keep it open." : "Move the mouse away to close the overlay."));
const { autostart, toggleAutostart } = useAutostart();
const changeAutostart = () => { failed.value = false; toggleAutostart().catch(() => (failed.value = true)); };

const page = ref<HTMLElement>();
watch(place, async () => {
  stop();
  message.value = null;
  touched.value = null;
  failed.value = false;
  await nextTick();
  // The new screen is read from its title, with the keyboard too.
  page.value?.scrollTo?.(0, 0);
  page.value?.querySelector?.("h1")?.focus?.({ preventScroll: true });
});
function back() {
  place.value = step.value > 0 ? { step: step.value - 1 } : "glance";
}
</script>

<template>
  <main ref="page" class="container setup">
    <div v-if="languageFailed" class="note-bad banner-line" role="alert">
      {{ t("{language} couldn't be loaded.", { language: LANGUAGES[languageFailed] }) }}
      <button @click="languageReady()">{{ t("Try again") }}</button>
    </div>
    <p v-if="failed" class="note-bad banner-line" role="alert">{{ t("The change couldn't be saved.") }}</p>

    <ol v-if="step >= 0 && !alone" class="steps">
      <li v-for="(name, i) in STEPS" :key="name" :class="{ now: i === step, done: i < step }" :aria-current="i === step ? 'step' : undefined">
        <b>{{ i < step ? "✓" : i + 1 }}</b><span>{{ t(name) }}</span>
      </li>
    </ol>

    <template v-if="step === 0">
      <template v-if="!alone">
        <h1 tabindex="-1">{{ t("Welcome to LazyPoe2") }}</h1>
        <p class="intro">{{ t("Three quick choices, already filled in. You can skip at any time.") }}</p>
      </template>
      <component :is="alone ? 'h1' : 'h2'" tabindex="-1">{{ t("Language of LazyPoe2") }}</component>
      <div class="langs" role="radiogroup" :aria-label="t('Language of LazyPoe2')">
        <label v-for="code in languages" :key="code" class="theme lang" :class="{ chosen: chosenLanguage === code }">
          <input type="radio" name="setup-language" :value="code" :checked="chosenLanguage === code" @change="save({ language: code })" />
          <LanguageFlag :code="code" />
          <span class="lname">{{ LANGUAGES[code] }}<small v-if="isBetaLanguage(code)"><span class="badge">{{ t("beta") }}</span> {{ t("translated by AI") }}</small></span>
        </label>
      </div>
      <BetaLanguageNote class="beta" />
      <p class="help">{{ t("Your game can be in any of these languages: items are read whatever you choose here.") }}</p>
    </template>

    <template v-else-if="step === 1">
      <h1 tabindex="-1">{{ t("Your shortcuts") }}</h1>
      <p class="intro">{{ t("In game, put the mouse on an item, then press one of these. To change one, click its key, then press the new key or mouse button.") }}</p>
      <div class="keys">
        <div v-for="row in KEYS" :key="row.id" class="pane keyrow" :class="{ live: isRecording(row.id, 'main') }">
          <div>
            <div class="name">{{ t(nameOf(row.id)) }}</div>
            <div v-if="touched !== row.id || !message" class="help">{{ t(row.help) }}</div>
          </div>
          <KeySlot :binding="bindingOf(settings, row.id, 'main')" :recording="isRecording(row.id, 'main')" :clearable="false" @record="record(row.id)" @clear="setBinding(row.id, 'main', NO_BINDING)" />
          <p v-if="touched === row.id && message && (isRecording(row.id, 'main') || !keyWarning(row.id))" class="message" role="status">{{ message }}</p>
          <p v-if="keyWarning(row.id)" class="warning">⚠ {{ keyWarning(row.id) }}</p>
        </div>
      </div>
      <p class="help">{{ t("Another overlay running? Use keys it doesn't use. Every shortcut is in Options → Shortcuts.") }}</p>
    </template>

    <template v-else-if="step === 3">
      <h1 tabindex="-1">{{ t("Ready. Try it now") }}</h1>
      <ol class="try">
        <li class="pane"><b>1</b><span>{{ t("Go back to the game and put the mouse on an item, in your inventory or your stash.") }}</span></li>
        <li class="pane"><b>2</b><KeyText :text="press" :keys="{ price: label('tradeSearch'), mod: label('modCheck') }" /></li>
        <li class="pane"><b>3</b><KeyText :text="keep" :keys="{ keep: label('keepOpen') }" /></li>
      </ol>
      <div class="pane tray">
        <p><strong>{{ t("Where is LazyPoe2?") }}</strong> {{ t("In the tray, near the Windows clock. Click its icon to open this window.") }}</p>
        <label class="check">
          <input type="checkbox" :checked="autostart" :disabled="devBuild && !autostart" @change="changeAutostart" />
          <span>
            <span class="name">{{ t("Start with Windows") }}</span>
            <span class="help">{{ t("LazyPoe2 waits in the tray, ready when you start the game.") }}</span>
            <span v-if="devBuild" class="help">{{ t("Development build: set it in the installed LazyPoe2, or this build would start with Windows.") }}</span>
          </span>
        </label>
      </div>
    </template>

    <!-- The view is the last of the settings at a glance, and a step of its own. -->
    <template v-else>
      <template v-if="step < 0">
        <h1 tabindex="-1">{{ t("Your settings, at a glance") }}</h1>
        <p class="note-good kept">{{ t("These are your settings now. One click keeps them all.") }}</p>
        <div class="pane sum">
          <span class="name">{{ t("Language") }}</span>
          <span class="val"><LanguageFlag :code="chosenLanguage" /> {{ LANGUAGES[chosenLanguage] }}</span>
          <button type="button" @click="place = { step: 0, alone: true }">{{ t("Change") }}</button>
        </div>
        <div class="pane sum">
          <span class="name">{{ t("Shortcuts") }}</span>
          <span class="val chips">
            <span>{{ t("Price check") }} <kbd>{{ label("tradeSearch") }}</kbd></span>
            <span>{{ t("Mod check") }} <kbd>{{ label("modCheck") }}</kbd></span>
            <span>{{ t("Trade site") }} <kbd>{{ label("tradeSite") }}</kbd></span>
          </span>
          <button type="button" @click="place = { step: 1, alone: true }">{{ t("Change") }}</button>
        </div>
      </template>
      <h1 v-else tabindex="-1">{{ t("Price check: which view opens by default?") }}</h1>
      <div :class="{ 'pane sumview': step < 0 }">
        <span v-if="step < 0" class="name">{{ t("Price check: view opened by default") }}</span>
        <div class="views" :class="{ low: step < 0 }" role="radiogroup" :aria-label="t('Price check: view opened by default')">
          <label v-for="view in VIEWS" :key="view.id" class="theme view" :class="{ chosen: settings.trade.view === view.id }">
            <ViewPicture class="art" :view="view.id" />
            <span>
              <span class="name">
                <input type="radio" name="setup-view" :value="view.id" :checked="settings.trade.view === view.id" @change="save({ trade: { view: view.id } })" />
                {{ t(view.name) }}
                <span v-if="view.id === 'simple' && step < 0 && !again" class="new">{{ t("New") }}</span>
              </span>
              <span class="help">{{ t(view.help) }}</span>
            </span>
          </label>
        </div>
        <p class="help">{{ t("Change it at any time with the Simple and Full buttons at the top of the price check, or in Options → Price check.") }}</p>
      </div>
    </template>
  </main>

  <footer class="setup-foot">
    <template v-if="step < 0">
      <button type="button" @click="place = { step: 0 }">{{ t("Go step by step") }}</button>
      <button type="button" class="accent" @click="emit('end')">{{ t("Keep these settings") }}</button>
    </template>
    <template v-else>
      <button type="button" @click="emit('end')">{{ t("Skip setup") }}</button>
      <button v-if="alone" type="button" class="accent" @click="place = 'glance'">{{ t("Back to your settings") }}</button>
      <div v-else>
        <button v-if="step > 0 || hasGlance" type="button" @click="back">{{ t("Back") }}</button>
        <button v-if="step < STEPS.length - 1" type="button" class="accent" @click="place = { step: step + 1 }">{{ t("Next") }}</button>
        <button v-else type="button" class="accent" @click="emit('end')">{{ t("Finish") }}</button>
      </div>
    </template>
  </footer>
</template>

<style scoped>
.container { flex: 1; min-height: 0; overflow-y: auto; padding: 0.85em 1.1em; background: var(--page); border-radius: 5px; color: var(--text2); }
p { margin: 0; }
h1 { margin: 0 0 0.3em; font-size: calc(var(--u) * 1.5); }
h2 { margin: 0.9em 0 0.45em; }
:is(h1, h2):focus { outline: none; }
.intro { margin-bottom: 0.8em; line-height: 1.4; }
.help { color: var(--muted); font-size: calc(var(--u) * 0.92); line-height: 1.38; }
.setup > .help { margin-top: 0.6em; }
.name { color: var(--text); font-weight: 700; }
.banner-line { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4em 0.6em; margin-bottom: 0.6em; }
kbd { padding: 0.05em 0.5em; font-size: 0.95em; font-weight: 700; }

.steps { display: flex; gap: 0.4em; margin: 0 0 1em; padding: 0; list-style: none; }
.steps li { flex: 1; display: flex; align-items: center; justify-content: center; gap: 0.45em; padding: 0.3em 0.2em 0.45em; border-bottom: 3px solid var(--line); color: var(--muted); font-size: calc(var(--u) * 0.92); font-weight: 600; line-height: 1.2; }
.steps b { flex: none; display: grid; place-items: center; width: 1.55em; height: 1.55em; border-radius: 50%; box-shadow: inset 0 0 0 1.5px var(--line2); font-size: 0.92em; }
.steps .now { border-color: var(--sel); color: var(--text); font-weight: 800; }
.steps .now b { background: var(--sel); color: var(--sel-ink); box-shadow: none; }
.steps .done { border-color: var(--good); color: var(--text2); }
.steps .done b { color: var(--good); box-shadow: inset 0 0 0 1.5px var(--good); }

/* A card to choose, as the themes of the options (ThemePicker.vue). */
.theme { display: flex; border: 2px solid transparent; border-radius: 9px; background: var(--raised); cursor: pointer; }
.theme:hover { border-color: var(--line2); }
.theme.chosen { border-color: var(--sel); }
.langs { display: grid; grid-template-columns: repeat(auto-fit, minmax(calc(var(--u) * 13), 1fr)); gap: 0.5em; }
.lang { align-items: center; gap: 0.65em; min-height: 3.1em; padding: 0.4em 0.75em; }
.lang svg { flex: none; width: 30px; height: 20px; }
.lname { color: var(--text); font-weight: 700; line-height: 1.25; }
.lname small { display: block; margin-top: 0.15em; color: var(--text2); font-size: calc(var(--u) * 0.84); font-weight: 400; }
.badge::first-letter { text-transform: uppercase; }
.beta { max-width: none; margin-top: 0.7em; }

.keys { display: grid; gap: 0.35em; }
.keyrow { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 0.1em 1em; padding: 0.42em 0.9em; }
.keyrow.live { outline: 1.5px solid var(--sel); outline-offset: -1px; }
.keyrow > p { grid-column: 1 / -1; margin-top: 0.1em; font-size: calc(var(--u) * 0.93); font-weight: 600; line-height: 1.35; }
.keyrow .message { color: var(--text); }
.keyrow .warning { color: var(--warn); }

.views { display: grid; grid-template-columns: 1fr 1fr; gap: 0.7em; margin: 0.5em 0 0.8em; }
.view { flex-direction: column; gap: 0.6em; padding: 0.7em; }
.art { display: block; width: 100%; max-height: 200px; }
.view .name { display: flex; align-items: center; gap: 0.45em; font-size: calc(var(--u) * 1.1); font-weight: 800; }
.view .help { display: block; margin-top: 0.3em; color: var(--text2); }
.new { padding: 0 0.45em; border-radius: 0.4em; background: var(--sel); color: var(--sel-ink); font-size: calc(var(--u) * 0.85); font-weight: 700; }

.try { display: grid; gap: 0.4em; margin: 0.6em 0 0.8em; padding: 0; list-style: none; }
.try li { display: flex; align-items: center; gap: 0.8em; padding: 0.6em 0.9em; color: var(--text); line-height: 1.45; }
.try b { flex: none; display: grid; place-items: center; width: 1.7em; height: 1.7em; border-radius: 50%; background: var(--sel); color: var(--sel-ink); }
.tray { padding: 0.7em 0.9em; }
.tray p { margin-bottom: 0.7em; line-height: 1.4; }
.tray strong { color: var(--text); }
.tray .check { align-items: flex-start; width: fit-content; }
.tray .check :is(.name, .help) { display: block; }

.kept { margin: 0.4em 0 0.6em; font-weight: 600; line-height: 1.35; }
.sum { display: grid; grid-template-columns: minmax(6em, auto) 1fr auto; align-items: center; gap: 0.8em; margin-bottom: 0.35em; padding: 0.5em 0.9em; }
.val { display: flex; align-items: center; gap: 0.5em; color: var(--text); }
.chips { flex-wrap: wrap; gap: 0.3em 1.1em; }
.chips span { white-space: nowrap; }
.sumview { padding: 0.6em 0.9em; }
.low { gap: 0.5em; margin: 0.45em 0 0.5em; }
.low .view { flex-direction: row; align-items: center; gap: 0.8em; padding: 0.55em; }
.low .art { flex: none; width: 128px; }

.setup-foot { flex: none; display: flex; justify-content: space-between; align-items: center; gap: 0.6em; padding: 0.6em 1em; border-radius: 5px; background: var(--page); }
.setup-foot div { display: flex; gap: 0.5em; }
.setup-foot button { padding: 0.42em 1.1em; }
.setup-foot .accent { min-width: 7em; }

@media (max-width: 640px) {
  .container { padding-block: 0.65em; }
  .setup-foot { padding-block: 0.45em; }
  .help { line-height: 1.3; }
  h1 { font-size: calc(var(--u) * 1.35); }
  h2 { margin: 0.5em 0 0.35em; }
  .intro { margin-bottom: 0.45em; line-height: 1.32; }
  .setup > .help { margin-top: 0.5em; }
  .steps { margin-bottom: 0.6em; }
  .steps li { gap: 0.35em; font-size: calc(var(--u) * 0.88); }
  .langs { grid-template-columns: 1fr 1fr; gap: 0.35em; }
  .lang { min-height: 2.4em; padding-block: 0.2em; }
  .beta { margin-top: 0.35em; padding-block: 0.3em; }
  .keyrow { padding-block: 0.28em; }
  .kept { margin: 0.2em 0 0.35em; }
  .sum { gap: 0.6em; padding-block: 0.25em; }
  .chips { gap: 0.12em 0.9em; }
  .sumview { padding-block: 0.3em; }
  .low { margin: 0.3em 0; }
  .low .view { flex-direction: column; align-items: stretch; gap: 0.4em; }
  .low .art { width: 100%; height: 58px; }
  .low .help { font-size: calc(var(--u) * 0.88); }
}
</style>
