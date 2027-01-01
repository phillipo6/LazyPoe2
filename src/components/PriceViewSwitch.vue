<script setup lang="ts">
// Simple or Full: the two views of the price check, under the item's name in both of them. Only what is
// shown changes: the search, its prices and the ticks stay, and nothing is sent.
import { t } from "../i18n";
import type { PriceView } from "../settings";

defineProps<{ simple: boolean }>();
const emit = defineEmits<{ view: [view: PriceView] }>();
</script>

<template>
  <div class="view-row">
    <span class="view-switch" role="group" :aria-label="t('Price check view')">
      <button type="button" :class="{ active: simple }" :aria-pressed="simple" @click="emit('view', 'simple')">{{ t("Simple") }}</button>
      <button type="button" :class="{ active: !simple }" :aria-pressed="!simple" @click="emit('view', 'full')">{{ t("Full") }}</button>
    </span>
    <span class="view-help">{{ simple ? t("Full: every filter and option.") : t("Simple: the price at a glance.") }}</span>
  </div>
</template>

<style scoped>
.view-row { display: flex; align-items: center; gap: 0.7em; min-height: 2.1em; padding: 0 0.45em; }
.view-switch { display: flex; flex: none; gap: 0.25em; }
.view-switch button { min-width: 5em; }
.view-help { min-width: 0; color: var(--text2); font-size: calc(var(--u) * 0.87); line-height: 1.2; }
</style>
