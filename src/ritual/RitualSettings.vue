<script setup lang="ts">
// Options > Experimental > Ritual rewards. Nothing is downloaded before the Download button, under what
// it does and what GGG says about it. The download goes on in LazyPoe2 itself (mod.rs): closing the options changes
// nothing, and its progress is right when they open again.
import { computed, onMounted, onUnmounted, ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { openUrl } from "@tauri-apps/plugin-opener";
import { resolveLeague } from "../prices";
import type { Settings } from "../settings";
import { t } from "../i18n";
import { DISCORD_URL } from "../links";
import { progressText, setText, someText, TERMS, waitText, type Status } from "./ritual";
import { GGG_SAYS, problem, say } from "./words";

const props = defineProps<{ settings: Settings }>();
const status = ref<Status | null>(null);
/** What is asked before going on: to download, or to turn off. */
const asking = ref<"download" | "off" | null>(null);
const failed = ref("");
const busy = ref(false);

const job = computed(() => status.value?.job ?? null);
const running = computed(() => !!job.value?.running);
const percent = computed(() => {
  const { done = 0, total = 0 } = job.value?.progress ?? {};
  return total ? Math.floor((done / total) * 100) : 0;
});
const stopped = computed(() => (running.value ? null : status.value?.unfinished));

async function run(action: () => Promise<Status>) {
  if (busy.value) return;
  busy.value = true;
  failed.value = "";
  try {
    status.value = await action();
    asking.value = null;
  } catch (e) {
    failed.value = String(e);
  } finally {
    busy.value = false;
  }
}
const download = (again: boolean) => run(async () => invoke<Status>("ritual_download", { league: await resolveLeague(props.settings.prices?.league ?? ""), again }));
const cancel = () => run(() => invoke<Status>("ritual_cancel"));
const turn = (on: boolean, erase = false) => run(() => invoke<Status>("ritual_turn", { on, delete: erase }));

function toggle() {
  if (!status.value) return;
  if (status.value.on) asking.value = asking.value === "off" ? null : "off";
  else if (status.value.set) void turn(true);
  else asking.value = asking.value === "download" ? null : "download";
}

let unlisten: UnlistenFn | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(async () => {
  unlisten = await listen<Status>("ritual-status", ({ payload }) => (status.value = payload));
  status.value = await invoke<Status>("ritual_status").catch(() => null);
  // The seconds the server asked to wait.
  timer = setInterval(() => { if (job.value?.wait) void invoke<Status>("ritual_status").then((s) => (status.value = s)).catch(() => {}); }, 1000);
});
onUnmounted(() => {
  unlisten?.();
  clearInterval(timer);
});
</script>

<template>
  <div v-if="status" class="ritual">
    <label class="check">
      <!-- Ticked by what is true, not by the click: Cancel leaves it as it was. -->
      <input type="checkbox" :checked="status.on" :disabled="busy || running" @click.prevent="toggle" />
      <span>
        <span class="name">{{ say("name") }} <span class="badge">{{ say("badge") }}</span></span>
        <span class="help">{{ say("help") }}</span>
        <span class="help">{{ say("unfinished") }}</span>
        <span v-if="status.on && !settings.screenRead" class="help">{{ say("needsRead") }}</span>
      </span>
    </label>
    <div class="more">
      <p class="help">{{ say("feedback") }} <button type="button" class="link" @click="openUrl(DISCORD_URL)">{{ t("Discord server") }}</button></p>
      <section v-if="asking === 'download' && !running && !stopped" class="ask" role="group" :aria-label="say('before')">
        <p class="name">{{ say("before") }}</p>
        <p>{{ say("what") }}</p>
        <p>{{ say("where") }}</p>
        <p>{{ say("apart") }}</p>
        <p class="position">{{ say("position", { quote: GGG_SAYS }) }}</p>
        <p class="position">{{ say("decide") }}</p>
        <p>{{ t("This product isn't affiliated with or endorsed by Grinding Gear Games in any way.") }} <button type="button" class="link" @click="openUrl(TERMS)">{{ say("terms") }}</button></p>
        <p class="folder help">{{ status.folder }}</p>
        <p class="actions">
          <button type="button" class="primary" :disabled="busy" @click="download(false)">{{ say("download") }}</button>
          <button type="button" :disabled="busy" @click="asking = null">{{ say("cancel") }}</button>
        </p>
      </section>
      <section v-if="asking === 'off' && !running" class="ask" role="group" :aria-label="say('off')">
        <p class="name">{{ say("off") }}</p>
        <p class="actions">
          <button type="button" :disabled="busy" @click="turn(false)">{{ say("keep") }}</button>
          <button type="button" :disabled="busy" @click="turn(false, true)">{{ say("erase") }}</button>
          <button type="button" :disabled="busy" @click="asking = null">{{ say("cancel") }}</button>
        </p>
      </section>
      <template v-if="running && job">
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="percent" :aria-label="say('name')"><span :style="{ width: `${percent}%` }"></span></div>
        <p class="line"><span>{{ progressText(job.progress) }}</span><button type="button" class="small" @click="cancel">{{ say("cancel") }}</button></p>
      </template>
      <template v-else-if="job?.error || stopped">
        <p v-if="job?.error" class="problem" role="alert">{{ problem(job.error) }} <template v-if="job.wait">{{ waitText(job.wait) }}</template></p>
        <p class="line">
          <span v-if="stopped">{{ someText(...stopped) }}</span>
          <button type="button" class="small" :disabled="busy || !!job?.wait" @click="download(false)">{{ say(job?.error ? "retry" : "resume") }}</button>
          <button type="button" class="small" :disabled="busy" @click="cancel">{{ say("cancel") }}</button>
        </p>
      </template>
      <p v-else-if="status.on && !status.set" class="line"><span>{{ say("lost") }}</span><button type="button" class="small" :disabled="busy" @click="download(false)">{{ say("download") }}</button></p>
      <template v-if="status.set">
        <p class="line"><span>{{ setText(status.set) }}</span><button v-if="!running && !stopped && !job?.error" type="button" class="small" :disabled="busy" @click="download(true)">{{ say("again") }}</button></p>
        <p v-if="!running && !stopped && !job?.error" class="help">{{ say("againHelp") }}</p>
      </template>
      <p v-if="failed" class="problem" role="alert">{{ problem(failed) }}</p>
    </div>
  </div>
</template>

<style scoped>
.ritual { margin-top: 0.7em; }
.more { margin-left: 1.7em; }
.more p { margin: 0.35em 0; }
.ask { margin: 0.5em 0; padding: 0.5em 0.8em; border: 1px solid var(--accent); border-radius: 8px; background: var(--pane-solid); }
.position { padding-left: 0.6em; border-left: 3px solid var(--accent); }
.folder { overflow-wrap: anywhere; }
.actions, .line { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6em; }
.bar { height: 0.8em; margin: 0.5em 0 0.3em; border: 1px solid var(--line2); border-radius: 0.4em; background: var(--pane-solid); overflow: hidden; }
.bar span { display: block; height: 100%; background: var(--accent); transition: width 0.2s; }
.problem { color: var(--text); font-weight: 600; }
</style>
