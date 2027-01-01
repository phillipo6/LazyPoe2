<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { ParsedItem } from "../item/parser";
import { utilityData, utilityPreview, thaumaturgicFluxes, withUsualSockets } from "../item/utility-crafting";
import { modData } from "../mod-data";
import { priceLabel, prices, valueLabel } from "../prices";
import { materialsValue } from "../item/crafting-cost";
import { t } from "../i18n";
import { gameName } from "../i18n-game";
import { craftingText } from "../crafting-text";
import { SPECIALISED_CURRENCIES } from "../item/specialised-crafting";
const props=defineProps<{item:ParsedItem;itemClass?:string;units?:string[];baseName?:string}>();
const chosen=ref("Artificer's Orb");
const socketLimit=ref<number | "">("");
const emptySockets=ref<number | "">("");
const restrictionsChecked=ref(false);
const replaceAugment=ref(false);
const benchUnlocked=ref(false);
watch(()=>props.item,()=>{socketLimit.value="";emptySockets.value="";restrictionsChecked.value=false;replaceAugment.value=false;benchUnlocked.value=false;});
/** The usual socket limit until one is entered. */
const assumptions=computed(()=>withUsualSockets({
  socketLimit:socketLimit.value === "" ? undefined : Number(socketLimit.value),
  emptySockets:emptySockets.value === "" ? undefined : Number(emptySockets.value),
  augmentRestrictionsChecked:restrictionsChecked.value,
  replaceAugment:replaceAugment.value,
  benchUnlocked:benchUnlocked.value,
},props.item,props.baseName ? modData.bases[props.baseName] : undefined));
const enterLimit=(event:Event)=>{ const {value}=event.target as HTMLInputElement; socketLimit.value=value === "" ? "" : Number(value); };
const preview=computed(()=>utilityPreview(props.item,props.itemClass,chosen.value,assumptions.value,props.baseName));
const cost=computed(()=>{
  const materials=preview.value.materials;
  if(materials?.length){
    const total=materialsValue(materials,prices.snapshot?.values);
    return total===undefined ? "" : valueLabel(total,props.units??[]);
  }
  return priceLabel(chosen.value,props.units??[]);
});
</script>
<template>
  <details class="pane utility-crafts">
    <summary>{{ t("Quality, sockets and augments — simulated effects and limits") }}</summary>
    <p>{{ t("Definitions include legacy items; availability depends on your league. A missing price does not establish removal.") }}</p>
    <select v-model="chosen" :aria-label="t('Crafting material')">
      <optgroup :label="t('Item skill levels and bases')"><option value="Perfect Flux">{{ gameName("Perfect Flux") }}</option><option value="Verisium Runeforging">{{ t(gameName("Verisium Runeforging")) }}</option></optgroup>
      <optgroup :label="t('Kalguuran gem levels')"><option v-for="name in thaumaturgicFluxes" :key="name" :value="name">{{ gameName(name) }}</option></optgroup>
      <optgroup :label="t('Specialised and destructive previews')"><option v-for="name in SPECIALISED_CURRENCIES" :key="name" :value="name">{{ gameName(name) }}</option></optgroup>
      <optgroup :label="t('Gem sockets and quality')"><option value="Lesser Jeweller's Orb">{{ gameName("Lesser Jeweller's Orb") }}</option><option value="Greater Jeweller's Orb">{{ gameName("Greater Jeweller's Orb") }}</option><option value="Perfect Jeweller's Orb">{{ gameName("Perfect Jeweller's Orb") }}</option><option value="Gemcutter's Prism">{{ gameName("Gemcutter's Prism") }}</option></optgroup>
      <optgroup :label="t('Vaal quality infusers')"><option value="Vaal Armourer's Infuser">{{ gameName("Vaal Armourer's Infuser") }}</option><option value="Vaal Blacksmith's Infuser">{{ gameName("Vaal Blacksmith's Infuser") }}</option><option value="Vaal Arcanist's Infuser">{{ gameName("Vaal Arcanist's Infuser") }}</option><option value="Vaal Catalysing Infuser">{{ gameName("Vaal Catalysing Infuser") }}</option></optgroup>
      <optgroup :label="t('Sockets and tablets')"><option value="Artificer's Orb">{{ gameName("Artificer's Orb") }}</option><option value="Ancient Infuser">{{ gameName("Ancient Infuser") }}</option></optgroup>
      <optgroup :label="t('Catalysts')"><option v-for="c in utilityData.catalysts" :key="c.name" :value="c.name">{{ gameName(c.name) }}</option></optgroup>
      <optgroup :label="t('Augments')"><option v-for="a in utilityData.augments" :key="a.name" :value="a.name">{{ gameName(a.name) }}</option></optgroup>
    </select>
    <details>
      <summary>{{ t("Simulation assumptions — never read from the game") }}</summary>
      <label>{{ t("Socket limit") }} <input :value="assumptions.socketLimit ?? ''" type="number" min="0" step="1" @change="enterLimit" /></label>
      <p v-if="assumptions.usualLimit || assumptions.socketLimit === undefined">{{ assumptions.usualLimit ? t("Filled in with the usual limit for this type of item, from player guides. An Exceptional item may have one more: change it if yours does.") : t("No limit is established for this item, so nothing is filled in: enter it if you know it.") }}</p>
      <label>{{ t("Empty sockets") }} <input v-model.number="emptySockets" type="number" min="0" step="1" /></label>
      <label><input v-model="replaceAugment" type="checkbox" /> {{ t("Replace a socketed augment: you say which one goes") }}</label>
      <label><input v-model="restrictionsChecked" type="checkbox" /> {{ t("Assume item restrictions and character-wide augment limits allow this insertion") }}</label>
      <label><input v-model="benchUnlocked" type="checkbox" /> {{ t("Assume the required Anvil recipe is unlocked") }}</label>
      <p>{{ t("These inputs only change the preview. They do not change your item or send an action to the game.") }}</p>
    </details>
    <p>{{ preview.eligible === true ? t('Eligible') : preview.eligible === false ? t('Not eligible') : t('Conditional: required state is not in this copy') }}</p>
    <p style="white-space: pre-line">{{ craftingText(preview.effect) }}</p>
    <p>{{ t(preview.limit ?? '') }}</p>
    <p v-if="preview.materials">{{ t('Recipe: {list}', { list: preview.materials.map(m=>`${m.count} ${gameName(m.name)}`).join(' + ') }) }}</p>
    <p v-if="units?.length">{{ t('Total per use: {cost}', { cost: cost || t('unavailable — price missing') }) }}</p>
    <p v-if="preview.replacesQuality">{{ t("The previous catalyst quality type is replaced; it is not stacked.") }}</p>
  </details>
</template>

<style scoped>
.utility-crafts { font-size: calc(var(--u) * 0.93); }
summary { font-weight: 600; }
p { margin: 0.3em 0; color: var(--text2); line-height: 1.3; }
label { display: flex; align-items: center; gap: 0.5em; margin: 0.25em 0; }
input[type="number"] { width: 5em; }
details details { margin-top: 0.3em; }
</style>
