<script setup lang="ts">
// A sentence with the player's own keys in it, drawn as keys. `text`: in English, each key as {name}.
import { computed } from "vue";
import { t } from "../i18n";

const props = defineProps<{ text: string; keys: Record<string, string> }>();
const EDGE = "\u0001";
/** Every other part is the name of a key: the translation may put them in another order. */
const parts = computed(() => t(props.text, Object.fromEntries(Object.keys(props.keys).map((name) => [name, EDGE + name + EDGE]))).split(EDGE));
</script>

<template>
  <span><template v-for="(part, i) in parts" :key="i"><kbd v-if="i % 2">{{ keys[part] }}</kbd><template v-else>{{ part }}</template></template></span>
</template>
