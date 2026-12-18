<script setup lang="ts">
// Options → Price check → Travel to hideout: the user's trade-site login (POESESSID), opt-in,
// behind a warning. The value is sent to the backend once and never comes back: the field then
// only shows ******. Also the user's account name, so the price check hides their own listings.
import { onMounted, onUnmounted, ref } from "vue";
import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getSettings, saveSettings, type Settings } from "../settings";
import { DEFAULT_TRADE_OPTIONS } from "../item/trade";
import { t } from "../i18n";

const settings = ref<Settings | null>(null);
const saved = ref(false);
const editing = ref(false);
const input = ref("");
const message = ref("");
const showGuide = ref(false);
/** The account name is shown as ****** once saved, like the login; Change shows the field again. */
const editingAccount = ref(false);
const accountInput = ref("");
/** The site's account page: the account name is at the top left, and the POESESSID cookie is set there. */
const openSite = () => openUrl("https://www.pathofexile.com/my-account");

const trade = () => ({ ...DEFAULT_TRADE_OPTIONS, ...settings.value?.trade });

async function setAccount(account: string) {
  const fresh = await getSettings();
  const next: Settings = { ...fresh, trade: { ...DEFAULT_TRADE_OPTIONS, ...fresh.trade, account: account.trim() } };
  settings.value = next;
  await saveSettings(next);
}

function changeAccount() {
  accountInput.value = trade().account;
  editingAccount.value = true;
}

async function saveAccount() {
  await setAccount(accountInput.value);
  accountInput.value = "";
  editingAccount.value = false;
}

async function removeAccount() {
  await setAccount("");
  editingAccount.value = false;
}

async function saveLogin() {
  message.value = "";
  try {
    const account = await invoke<string | null>("trade_login_set", { id: input.value });
    input.value = "";
    saved.value = true;
    editing.value = false;
    if (account) {
      await setAccount(account);
      message.value = t("Saved. Your account was found.");
    } else {
      message.value = t("Saved. Type your account name below to hide your own items.");
    }
  } catch (e) {
    message.value = String(e);
  }
}

async function removeLogin() {
  message.value = "";
  try {
    await invoke("trade_login_clear");
    saved.value = false;
    editing.value = false;
    message.value = t("Login removed from this PC.");
  } catch (e) {
    message.value = String(e);
  }
}

let unlisten: UnlistenFn | undefined;
onMounted(async () => {
  settings.value = await getSettings();
  saved.value = await invoke<boolean>("trade_login_status").catch(() => false);
  unlisten = await listen<Settings>("settings-changed", ({ payload }) => (settings.value = payload));
});
onUnmounted(() => unlisten?.());
</script>

<template>
  <div v-if="settings" class="login">
    <p class="name">{{ t("Your account") }}</p>
    <div class="row">
      <template v-if="trade().account && !editingAccount">
        <input class="account" type="text" value="******" readonly />
        <button @click="changeAccount">{{ t("Change") }}</button>
        <button @click="removeAccount">{{ t("Remove") }}</button>
      </template>
      <template v-else>
        <input
          v-model="accountInput"
          class="account"
          type="text"
          placeholder="Name#1234"
          autocomplete="off"
          spellcheck="false"
          @keydown.enter="saveAccount"
        />
        <button :disabled="!accountInput.trim()" @click="saveAccount">{{ t("Save") }}</button>
        <button v-if="editingAccount" @click="editingAccount = false">{{ t("Cancel") }}</button>
      </template>
      <button class="link" @click="openSite">{{ t("Open pathofexile.com") }} ↗</button>
    </div>
    <p class="help">{{ t("Your Path of Exile account name, with its # and 4 digits: pathofexile.com shows it at the top left once you're logged in (“Logged in as Name#1234”). Only used on this PC, to leave your own items for sale out of the prices: it isn't sent anywhere and nobody sees it.") }}</p>

    <p class="name next">{{ t("Travel to hideout from the overlay") }}</p>
    <div class="danger">
      <p class="rule">⚠ {{ t("This uses your login to the Path of Exile website (POESESSID).") }}</p>
      <p>
        {{ t("Anyone who has it is logged in as you: never share it, never post it. GGG doesn't officially allow tools to use it: use it at your own risk; LazyPoe2 can't be held responsible.") }}
      </p>
      <p>
        {{ t("LazyPoe2 keeps it encrypted on this PC (only your Windows account can read it), sends it only to pathofexile.com, and never writes it in its logs or diagnostic info. Logging out of the website makes it stop working.") }}
      </p>
    </div>

    <div class="row field">
      <template v-if="saved && !editing">
        <input class="secret" type="text" value="******" readonly />
        <button @click="editing = true">{{ t("Change") }}</button>
        <button @click="removeLogin">{{ t("Remove") }}</button>
      </template>
      <template v-else>
        <input v-model="input" class="secret" type="password" placeholder="POESESSID" autocomplete="off" spellcheck="false" @keydown.enter="saveLogin" />
        <button :disabled="!input.trim()" @click="saveLogin">{{ t("Save") }}</button>
        <button v-if="editing" @click="editing = false">{{ t("Cancel") }}</button>
      </template>
      <button class="link" @click="showGuide = !showGuide">{{ t("Where do I find it?") }}</button>
    </div>
    <p v-if="message" class="message">{{ message }}</p>

    <ol v-if="showGuide" class="guide">
      <li>
        {{ t("In your browser, open pathofexile.com and log in.") }}
        <button class="link" @click="openSite">{{ t("Open pathofexile.com") }} ↗</button>
      </li>
      <li>{{ t("Press F12 to open the developer tools.") }}</li>
      <li>{{ t("Chrome, Edge, Opera, Brave: tab Application → Cookies → https://www.pathofexile.com. Firefox: tab Storage → Cookies → https://www.pathofexile.com.") }}</li>
      <li>{{ t("Find the line named POESESSID and copy its value (32 letters and digits).") }}</li>
      <li>{{ t("Paste it here and click Save. Then a house button shows next to the Instant Buyout prices.") }}</li>
    </ol>
  </div>
</template>

<style scoped>
.name { color: #e8e2d0; margin: 0.3rem 0; }
.next { margin-top: 0.8rem; }
.row { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
.field { margin-top: 0.5rem; }
input { background: #17140f; color: #e8e2d0; border: 1px solid #3a342a; border-radius: 4px; padding: 0.25rem 0.45rem; font: inherit; }
.account { width: 14rem; }
.secret { width: 16rem; font-family: monospace; }
button { background: #1e1a15; color: #c9c2ad; border: 1px solid #3a342a; border-radius: 4px; padding: 0.2rem 0.6rem; cursor: pointer; font: inherit; }
button:disabled { opacity: 0.5; cursor: default; }
button.link { background: none; border: none; color: #2fd6a6; text-decoration: underline; padding: 0; }
.danger { border: 1px solid #a8433a; background: #2a1512; border-radius: 4px; padding: 0.4rem 0.7rem; color: #e8c8c0; font-size: 0.9em; }
.danger p { margin: 0.25rem 0; }
.rule { color: #ff8a7a; font-weight: 600; }
.help { color: #8a8170; font-size: 0.85em; margin: 0.2rem 0 0.6rem; }
.message { color: #c9c2ad; font-size: 0.85em; margin: 0.3rem 0; }
.guide { color: #c9c2ad; font-size: 0.85em; margin: 0.4rem 0 0; padding-left: 1.3rem; }
.guide li { margin: 0.15rem 0; }
</style>
