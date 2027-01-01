// "Start with Windows": kept by Windows itself (Run key), not in the settings file.
import { onMounted, ref } from "vue";
import { disable, enable, isEnabled } from "@tauri-apps/plugin-autostart";

/**
 * Development build: it would register its own exe (target\\debug, with a console window) to start
 * with Windows. Only unticking is allowed then.
 */
export const devBuild = import.meta.env.DEV;

export function useAutostart() {
  const autostart = ref(false);
  const read = async () => { autostart.value = await isEnabled().catch(() => false); };
  async function toggleAutostart() {
    try {
      await (autostart.value ? disable() : enable());
    } finally {
      await read();
    }
  }
  onMounted(read);
  return { autostart, toggleAutostart };
}
