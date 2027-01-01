<script setup lang="ts">
// A small drawing of one of the price check's two views, in the colours of Stained slate: it follows the size
// of its place and has no word to translate.
import type { PriceView } from "../settings";
defineProps<{ view: PriceView }>();
</script>

<template>
  <svg aria-hidden="true" viewBox="0 0 230 134">
    <template v-if="view === 'simple'">
      <rect x="47" y="3" width="136" height="128" rx="5" fill="#26282b" stroke="#6b7090" stroke-width="1"/><rect x="51" y="6" width="128" height="14" rx="3" fill="#0b0c0d"/>
      <rect x="56" y="11" width="34" height="4" rx="2" fill="#e8e8f0" opacity="1"/><g><path fill="#c23a2e" opacity=".9" d="M145 20l3-14h8l-3 14z"/><path fill="#e8a12c" opacity=".9" d="M153 20l3-14h8l-3 14z"/>
      <path fill="#2f8f5b" opacity=".9" d="M161 20l3-14h8l-3 14z"/><path fill="#2c56b8" opacity=".9" d="M169 20l3-14h8l-3 14z"/></g><rect x="51" y="23" width="128" height="37" rx="3" fill="#0d0e0f"/>
      <rect x="57" y="28" width="34" height="3" rx="1.5" fill="#c3c5d2" opacity="1"/><circle cx="64" cy="44" r="7" fill="#ffd257"/><text x="76" y="50.500" font-size="19" font-weight="800" fill="#ffd257">5</text>
      <rect x="91" y="41" width="38" height="6" rx="3" fill="#ffd257" opacity="1"/><rect x="150" y="28" width="24" height="3" rx="1.5" fill="#9cecb4" opacity="1"/>
      <rect x="51" y="64" width="128" height="10" rx="2.5" fill="#7f4e10" stroke="#fff"/><rect x="54" y="66.5" width="5" height="5" rx="1.2" fill="#fff" stroke="#fff" stroke-width=".7"/>
      <rect x="63" y="67.4" width="52" height="3.2" rx="1.6" fill="#fff" opacity="1"/><rect x="51" y="76" width="128" height="10" rx="2.5" fill="#8f2b62" stroke="#fff"/>
      <rect x="54" y="78.5" width="5" height="5" rx="1.2" fill="#fff" stroke="#fff" stroke-width=".7"/><rect x="63" y="79.4" width="70" height="3.2" rx="1.6" fill="#fff" opacity="1"/>
      <rect x="51" y="90" width="128" height="9" rx="2" fill="#121314"/><rect x="51" y="90" width="16" height="9" rx="2" fill="#9cecb4"/><circle cx="76" cy="94.5" r="2.6" fill="#ffd257"/>
      <rect x="82" y="93" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/><rect x="152" y="93" width="22" height="3" rx="1.5" fill="#8f929c" opacity="1"/><rect x="51" y="101" width="128" height="9" rx="2" fill="#121314"/>
      <rect x="51" y="101" width="16" height="9" rx="2" fill="#f0a65a"/><circle cx="76" cy="105.5" r="2.6" fill="#ffd257"/><rect x="82" y="104" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/>
      <rect x="148" y="104" width="26" height="3" rx="1.5" fill="#8f929c" opacity="1"/><rect x="51" y="114" width="92" height="12" rx="3" fill="#ffd257"/><rect x="146" y="114" width="33" height="12" rx="3" fill="#3a3e52"/>
    </template>
    <template v-else>
      <rect x="3" y="3" width="122" height="128" rx="5" fill="#26282b" stroke="#6b7090" stroke-width="1"/><rect x="128" y="3" width="99" height="128" rx="5" fill="#26282b" stroke="#6b7090" stroke-width="1"/>
      <rect x="7" y="6" width="114" height="14" rx="3" fill="#0b0c0d"/><rect x="12" y="11" width="34" height="4" rx="2" fill="#e8e8f0" opacity="1"/><g><path fill="#c23a2e" opacity=".9" d="M87 20l3-14h8l-3 14z"/>
      <path fill="#e8a12c" opacity=".9" d="M95 20l3-14h8l-3 14z"/><path fill="#2f8f5b" opacity=".9" d="M103 20l3-14h8l-3 14z"/><path fill="#2c56b8" opacity=".9" d="M111 20l3-14h8l-3 14z"/></g>
      <rect x="7" y="23" width="36" height="8" rx="2.5" fill="#f2f2ef"/><rect x="46" y="23" width="36" height="8" rx="2.5" fill="#3a3e52"/><rect x="85" y="23" width="36" height="8" rx="2.5" fill="#3a3e52"/>
      <rect x="7" y="34" width="114" height="18" rx="3" fill="#0d0e0f" stroke="#6b7090" stroke-width=".6"/><rect x="11" y="38" width="22" height="3" rx="1.5" fill="#c3c5d2" opacity="1"/>
      <rect x="40" y="36.5" width="20" height="5" rx="1.5" fill="#000" stroke="#7f839b" stroke-width=".5"/><rect x="68" y="38" width="20" height="3" rx="1.5" fill="#c3c5d2" opacity="1"/>
      <rect x="95" y="36.5" width="20" height="5" rx="1.5" fill="#000" stroke="#7f839b" stroke-width=".5"/><rect x="11" y="45" width="22" height="3" rx="1.5" fill="#c3c5d2" opacity="1"/>
      <rect x="40" y="43.5" width="20" height="5" rx="1.5" fill="#000" stroke="#7f839b" stroke-width=".5"/><rect x="68" y="45" width="20" height="3" rx="1.5" fill="#c3c5d2" opacity="1"/>
      <rect x="95" y="43.5" width="20" height="5" rx="1.5" fill="#000" stroke="#7f839b" stroke-width=".5"/><rect x="7" y="55" width="114" height="10" rx="2.5" fill="#7f4e10" stroke="#fff"/>
      <rect x="10" y="57.5" width="5" height="5" rx="1.2" fill="#fff" stroke="#fff" stroke-width=".7"/><rect x="19" y="58.4" width="32" height="3.2" rx="1.6" fill="#fff" opacity="1"/>
      <rect x="88" y="57.4" width="13" height="5.200" rx="1.4" fill="#0a0b10" stroke="#7f839b" stroke-width=".5"/><rect x="105" y="57.4" width="13" height="5.200" rx="1.4" fill="#0a0b10" stroke="#7f839b" stroke-width=".5"/>
      <rect x="7" y="66.6" width="114" height="10" rx="2.5" fill="#26190a"/><rect x="10" y="69.1" width="5" height="5" rx="1.2" fill="#0c0d0e" stroke="#8a8d98" stroke-width=".7"/>
      <rect x="19" y="70" width="40" height="3.2" rx="1.6" fill="#c6d6ff" opacity="1"/><rect x="88" y="69" width="13" height="5.200" rx="1.4" fill="#0a0b10" stroke="#7f839b" stroke-width=".5"/>
      <rect x="105" y="69" width="13" height="5.200" rx="1.4" fill="#0a0b10" stroke="#7f839b" stroke-width=".5"/><rect x="7" y="78.2" width="114" height="10" rx="2.5" fill="#2c56b8" stroke="#fff"/>
      <rect x="10" y="80.7" width="5" height="5" rx="1.2" fill="#fff" stroke="#fff" stroke-width=".7"/><rect x="19" y="81.60000000000001" width="46" height="3.2" rx="1.6" fill="#fff" opacity="1"/>
      <rect x="88" y="80.6" width="13" height="5.200" rx="1.4" fill="#0a0b10" stroke="#7f839b" stroke-width=".5"/><rect x="105" y="80.6" width="13" height="5.200" rx="1.4" fill="#0a0b10" stroke="#7f839b" stroke-width=".5"/>
      <rect x="7" y="89.8" width="114" height="10" rx="2.5" fill="#172444"/><rect x="10" y="92.3" width="5" height="5" rx="1.2" fill="#0c0d0e" stroke="#8a8d98" stroke-width=".7"/>
      <rect x="19" y="93.2" width="36" height="3.2" rx="1.6" fill="#c6d6ff" opacity="1"/><rect x="88" y="92.19999999999999" width="13" height="5.200" rx="1.4" fill="#0a0b10" stroke="#7f839b" stroke-width=".5"/>
      <rect x="105" y="92.19999999999999" width="13" height="5.200" rx="1.4" fill="#0a0b10" stroke="#7f839b" stroke-width=".5"/><rect x="7" y="101.4" width="114" height="10" rx="2.5" fill="#8f2b62" stroke="#fff"/>
      <rect x="10" y="103.9" width="5" height="5" rx="1.2" fill="#fff" stroke="#fff" stroke-width=".7"/><rect x="19" y="104.80000000000001" width="42" height="3.2" rx="1.6" fill="#fff" opacity="1"/>
      <rect x="88" y="103.8" width="13" height="5.200" rx="1.4" fill="#0a0b10" stroke="#7f839b" stroke-width=".5"/><rect x="105" y="103.8" width="13" height="5.200" rx="1.4" fill="#0a0b10" stroke="#7f839b" stroke-width=".5"/>
      <rect x="7" y="115" width="72" height="12" rx="3" fill="#ffd257"/><rect x="82" y="115" width="39" height="12" rx="3" fill="#3a3e52"/><rect x="133" y="9" width="30" height="4" rx="2" fill="#e8e8f0" opacity="1"/>
      <rect x="132" y="18" width="91" height="9" rx="2" fill="#121314"/><rect x="132" y="18" width="16" height="9" rx="2" fill="#9cecb4"/><circle cx="157" cy="22.5" r="2.6" fill="#ffd257"/>
      <rect x="163" y="21" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/><rect x="204" y="21" width="14" height="3" rx="1.5" fill="#8f929c" opacity="1"/><rect x="132" y="28.8" width="91" height="9" rx="2" fill="#121314"/>
      <rect x="132" y="28.8" width="16" height="9" rx="2" fill="#f0a65a"/><circle cx="157" cy="33.3" r="2.6" fill="#ffd257"/><rect x="163" y="31.8" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/>
      <rect x="204" y="31.8" width="14" height="3" rx="1.5" fill="#8f929c" opacity="1"/><rect x="132" y="39.6" width="91" height="9" rx="2" fill="#121314"/><rect x="132" y="39.6" width="16" height="9" rx="2" fill="#f0a65a"/>
      <circle cx="157" cy="44.1" r="2.6" fill="#ffd257"/><rect x="163" y="42.6" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/><rect x="204" y="42.6" width="14" height="3" rx="1.5" fill="#8f929c" opacity="1"/>
      <rect x="132" y="50.400000000000006" width="91" height="9" rx="2" fill="#121314"/><rect x="132" y="50.400000000000006" width="16" height="9" rx="2" fill="#9cecb4"/><circle cx="157" cy="54.900000000000006" r="2.6" fill="#ffd257"/>
      <rect x="163" y="53.400000000000006" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/><rect x="204" y="53.400000000000006" width="14" height="3" rx="1.5" fill="#8f929c" opacity="1"/>
      <rect x="132" y="61.2" width="91" height="9" rx="2" fill="#121314"/><rect x="132" y="61.2" width="16" height="9" rx="2" fill="#f0a65a"/><circle cx="157" cy="65.7" r="2.6" fill="#ffd257"/>
      <rect x="163" y="64.2" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/><rect x="204" y="64.2" width="14" height="3" rx="1.5" fill="#8f929c" opacity="1"/>
      <rect x="132" y="72" width="91" height="9" rx="2" fill="#121314"/><rect x="132" y="72" width="16" height="9" rx="2" fill="#9cecb4"/><circle cx="157" cy="76.5" r="2.6" fill="#ffd257"/>
      <rect x="163" y="75" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/><rect x="204" y="75" width="14" height="3" rx="1.5" fill="#8f929c" opacity="1"/>
      <rect x="132" y="82.80000000000001" width="91" height="9" rx="2" fill="#121314"/><rect x="132" y="82.80000000000001" width="16" height="9" rx="2" fill="#f0a65a"/><circle cx="157" cy="87.30000000000001" r="2.6" fill="#ffd257"/>
      <rect x="163" y="85.80000000000001" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/><rect x="204" y="85.80000000000001" width="14" height="3" rx="1.5" fill="#8f929c" opacity="1"/>
      <rect x="132" y="93.60000000000001" width="91" height="9" rx="2" fill="#121314"/><rect x="132" y="93.60000000000001" width="16" height="9" rx="2" fill="#f0a65a"/><circle cx="157" cy="98.10000000000001" r="2.6" fill="#ffd257"/>
      <rect x="163" y="96.60000000000001" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/><rect x="204" y="96.60000000000001" width="14" height="3" rx="1.5" fill="#8f929c" opacity="1"/>
      <rect x="132" y="104.4" width="91" height="9" rx="2" fill="#121314"/><rect x="132" y="104.4" width="16" height="9" rx="2" fill="#9cecb4"/><circle cx="157" cy="108.9" r="2.6" fill="#ffd257"/>
      <rect x="163" y="107.4" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/><rect x="204" y="107.4" width="14" height="3" rx="1.5" fill="#8f929c" opacity="1"/>
      <rect x="132" y="115.2" width="91" height="9" rx="2" fill="#121314"/><rect x="132" y="115.2" width="16" height="9" rx="2" fill="#f0a65a"/><circle cx="157" cy="119.7" r="2.6" fill="#ffd257"/>
      <rect x="163" y="118.2" width="16" height="3" rx="1.5" fill="#e8e8f0" opacity="1"/><rect x="204" y="118.2" width="14" height="3" rx="1.5" fill="#8f929c" opacity="1"/>
    </template>
  </svg>
</template>
