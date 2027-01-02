<script setup lang="ts">
import AppIcon from "./AppIcon.vue";
// Main window's help: what LazyPoe2 does, each feature with its shortcut (as set in the options).
import type { IconName } from "../icons";
import { computed } from "vue";
import { t } from "../i18n";
import type { Binding, Settings } from "../settings";

const props = defineProps<{ settings: Settings | null }>();
const emit = defineEmits<{ openOptions: []; openHelp: [] }>();

interface Feature {
  icon: IconName;
  name: string;
  text: string;
  key?: Binding;
  /** Feature without a shortcut of its own: no key shown. */
  noKey?: boolean;
}

const features = computed<Feature[]>(() => {
  const s = props.settings;
  const keys = s?.shortcuts;
  const list: (Feature | false)[] = [
    { icon: "palette", name: "Theme", noKey: true, text: "Choose Stained slate (default: coloured glass on dark stone), Stained glass, Slate and gold (sober: dark stone, thin gold lines), Amethyst and gold, or Minimal in Options > Language and window. The theme is saved for all windows; screen note styles and the colours you chose are preserved." },
    { icon: "settings", name: "First setup", noKey: true, text: "Once, when LazyPoe2 first opens: your language, the main shortcuts, and which price check opens by default, Simple or Full. Each choice is saved at once and you can skip at any time. Open it again at the top of the options." },
    { icon: "globe", name: "Language", noKey: true, text: "Choose English, French, Spanish, Russian, Korean or Traditional Chinese in Options > Language and window. An item copied from a game in one of these languages is read whatever the interface language. Spanish, Russian, Korean and Traditional Chinese are in beta: translated by AI, in languages the developer doesn't speak. Mistakes are likely and some names can stay in English: please report them on GitHub or Discord, with the buttons under the language." },
    { icon: "notebook-pen", name: "Notepad", key: keys?.notepad, text: "Choose title, format and screen style before saving. New notes start with transparent backgrounds. Save plain text, bullets or tasks locally, each with a title; deleting a note asks for confirmation. Pin styled screen notes, with or without their title; drag or resize them while the main menu is focused; otherwise they lock and let clicks pass through." },
    { icon: "coins", name: "Wealth", noKey: true, text: "Refresh reads the fixed stash tab open in the game and recognises it by itself: Currency, Expedition, Breach, Abyss, Fragments, Essences, Delirium, Ritual, runes and other socketable items. Each click reads one tab, or one of its pages: the others keep their last reading, and the total adds them all. Send /played returns to Wealth with its result while the game remains in front. Refresh stays a separate click." },
    {
      icon: "search",
      name: "Mod check",
      key: keys?.modCheck,
      text: "Hover an item in game and press it: its modifiers' tiers, what each currency can still add (click one in the bar), your rules in colour, on implicits too.",
    },
    !!s?.itemCheck?.showScore && {
      icon: "search",
      name: "Gear score",
      noKey: true,
      text: "Each modifier's tier is worth points, added up with a verdict. An unfinished item also shows its potential: the score it would have with its free slots filled as well as the others. Points and verdicts are yours to change in Options → Item check.",
    },
    {
      icon: "search",
      name: "How close to the best roll",
      noKey: true,
      text: "Optional, off by default: beside each modifier, a small percentage tells how close its value is to the best one possible on that base, all tiers together. A poor T1 and a perfect T1 no longer look the same. Turn it on in Options → Item check.",
    },
    {
      icon: "coins",
      name: "Price check",
      key: keys?.tradeSearch,
      text: "The item's price on the trade site, with its search editable in the overlay. One slider lowers every minimum at once, down to 50% of the item's values. On a normal or magic item, the item level is ticked at first, and what makes the base exceptional: quality above 20% or an extra socket. A waystone is searched by its tier and what it shows (item rarity, pack size…). A unique is searched among copies in the same Corrupted state as yours at first. An unidentified unique also shows the uniques it can be, each with a button for its price. Click a line of a listing opened with the eye to sort the listings by it, highest or lowest first.",
    },
    {
      icon: "coins",
      name: "Price check: simple view",
      key: keys?.tradeSearch,
      text: "A shorter price check: one suggested price, the prices it comes from, a few lines to tick and the four cheapest listings with their gear score. The suggested price is the middle one of what the cheapest sellers ask, not what items sold for. When the listings can't give a fair one, it says why instead. Choose Simple or Full under the item's name: your choice is kept.",
    },
    {
      icon: "hammer",
      name: "Advanced Crafting",
      key: keys?.advancedCrafting,
      text: "Every crafting method in one place, by family, with a search: what works on the item, why not, and its possible results. Chain steps on a simulated copy with their cost. Method 1 and the guided recipes (ring, Energy Shield helmet, body armour), experimental, tell you the next step towards the item you want. Open it with the hammer on an item or in its price check, or give it a shortcut. Nothing is crafted in the game.",
    },
    {
      icon: "search",
      name: "Advanced Trading",
      key: keys?.advancedTrading,
      text: "The trade site's whole search in the overlay: every filter, every modifier, groups of modifiers, sort orders and the bulk exchange. Filled from the item you copied, or empty without one. Open it from the price check or give it a shortcut. It only searches when you press Search.",
    },
    {
      icon: "globe",
      name: "Trade site",
      key: keys?.tradeSite,
      text: "Opens the item's search on the trade site, in your browser.",
    },
    {
      icon: "house",
      name: "Travel to a seller's hideout",
      noKey: true,
      text: "Optional, off by default, at your own risk: a house button next to the offers. It needs your trade-site login, saved in Options → Price check; turning travel off keeps that login for your searches. GGG hasn't documented it for other apps, and your account could be sanctioned. Read Options → Price check before turning it on.",
    },
    {
      icon: "map",
      name: "Map check",
      noKey: true,
      text: "A waystone or tablet copied with the mod check: mark its modifiers brick, dangerous or wanted for your build. Its own stats, such as item rarity or revives, can be marked by their value (off by default).",
    },
    {
      icon: "search",
      name: "Stash search",
      noKey: true,
      text: "From your map check rules, a short text to copy with one button and paste in the search box of your stash: the waystones that suit your build light up. What can't fit is named. For the game in English. The developer tried it in the game, in English, and it seems to work: your feedback is welcome.",
    },
    {
      icon: "map",
      name: "Expedition",
      key: s?.screenRead ? keys?.screenRead : undefined,
      noKey: !s?.screenRead,
      text: "Uncharted Waters, on the Atlas: the tier, the zone and a short description of each island rumour, read on screen when you press the key. In Options → Expedition, the rumours, the runes of the Remnants and the Sagas: change every tier and text, delete some, add your own. Experimental: a rumour that isn't certain is said not to be recognised.",
    },
    !!s?.screenRead && {
      icon: "eye",
      name: "Screen read",
      key: keys?.screenRead,
      text: "On the Runeshape tome, each rune's price, and what sellers ask for a gem when you click its label. In your Currency tab, what each stack is worth. At the Well of Souls, the tier of each option, and the whole list of modifiers of Heart of the Well. Experimental: it reads the screen (Windows OCR) and may miss or misread a line.",
    },
    {
      icon: "eye",
      name: "Ritual rewards",
      key: s?.screenRead ? keys?.screenRead : undefined,
      noKey: !s?.screenRead,
      text: "Work in progress, off by default: on the Ritual's Favours window, the screen read key writes the price of the rewards it recognises by their pictures. “?” means that it isn't sure. Those pictures come from GGG's server, only once you press Download: GGG has not approved this, so read the warning first. Turn it on in Options → Experimental. It may not work for you: your feedback is welcome on Discord.",
    },
    {
      icon: "eye",
      name: "Colours on the game's tooltip",
      noKey: true,
      text: "Hold Alt over an item: the game's own tooltip takes the colours of your tier marks, and its best tiers stand out. On a waystone or tablet, it takes those of your map check marks. On by default; turn it off in Options → Item check. The game can be in English, French, Spanish, Russian, Korean or Traditional Chinese, but only English was tested in the game.",
    },
    !!s?.chatCommands && {
      icon: "house",
      name: "Go to hideout",
      key: keys?.hideout,
      text: "Types /hideout in the game chat.",
    },
    {
      icon: "settings",
      name: "Your own chat commands and messages",
      noKey: true,
      text: "Optional: in Options → Chat commands, give a command such as /kills, or a message such as thanks, a key or a mouse button. One press sends it once, only while the game is in front. A message can be public.",
    },
  ];
  return list.filter((f): f is Feature => !!f);
});
const isSet = (b?: Binding) => !!b?.code;
</script>

<template>
  <section class="guide">
    <ul>
      <li v-for="f in features" :key="f.name">
        <AppIcon class="icon" :name="f.icon" />
        <span class="name">{{ t(f.name) }}</span>
        <span class="key">
          <kbd v-if="!f.noKey && isSet(f.key)">{{ f.key!.label }}</kbd>
          <button v-else-if="!f.noKey" class="unset" :title="t('Set a key in the Options')" @click="emit('openOptions')">
            {{ t("no key") }}
          </button>
        </span>
        <span class="text">{{ t(f.text) }}</span>
      </li>
      <li>
        <AppIcon class="icon" name="settings" />
        <button class="name link" @click="emit('openOptions')">{{ t("Options") }}</button>
        <span class="key"></span>
        <span class="text">{{ t("Shortcuts, build profiles, item and map rules, prices, backup of your settings.") }}</span>
      </li>
    </ul>
    <p class="detailed"><button class="link" @click="emit('openHelp')">{{ t("Detailed help: how to use each feature") }} →</button></p>
    <details class="closing">
      <summary>{{ t("How the overlay closes") }}</summary>
      <p>
        {{
          t(
            "Hover an item in Path of Exile 2 and press the mod check shortcut. The overlay closes when you click next to it, move the mouse away (hold the keep-open key or the shortcut to prevent it), click its ×, use the close shortcut, or leave the game. With the “stays open” mod check, moving the mouse away doesn't close it. Pin it to keep it open, move it and resize it.",
          )
        }}
      </p>
    </details>
  </section>
</template>

<style scoped>
.guide { container-type: inline-size; color: var(--text2); }
ul { list-style: none; padding: 0; margin: 0 0 0.6em; display: grid; grid-template-columns: auto auto auto 1fr; row-gap: 0.15em; }
li { display: grid; grid-template-columns: 2em 11em 9em 1fr; grid-template-columns: subgrid; grid-column: 1 / -1; column-gap: 0.7em; align-items: center; padding: 0.35em 0.8em; background: var(--pane-solid); border-radius: 5px; }
.icon { text-align: center; }
.name { color: var(--text); font-weight: 700; white-space: nowrap; }
.unset { padding: 0.05em 0.5em; background: none; color: var(--warn); outline: 1px dashed var(--line2); outline-offset: -1px; font-size: 0.88em; white-space: nowrap; }
.detailed { margin: 0 0 0.5em; }
.closing p { margin: 0.4em 0 0 1em; }
/* Narrow window: names and keys, which take the width they need in every language, would leave the text
   less than a word and push it out of the window. It goes under them. */
@container (max-width: 46em) {
  ul { grid-template-columns: minmax(0, 1fr); }
  li { grid-template-columns: auto minmax(0, 1fr) auto; }
  .name { white-space: normal; }
  .text { grid-column: 2 / -1; }
}
</style>
