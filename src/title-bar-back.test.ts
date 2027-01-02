import { expect, it } from "vitest";
import titleBar from "./components/TitleBar.vue?raw";
import mainView from "./views/MainView.vue?raw";

// No component mount harness exists, so this checks the wiring in the sources.
it("Wealth and Notepad are left through the title bar's back arrow", () => {
  expect(titleBar).toContain("backOpen?: boolean");
  expect(titleBar).toMatch(/v-if="backOpen"[\s\S]*?:aria-label="t\('Back'\)"[\s\S]*?@click="\$emit\('back'\)"/);
  // The back arrow comes before Help.
  expect(titleBar.indexOf('v-if="backOpen"')).toBeLessThan(titleBar.indexOf('class="help"'));
  expect(mainView).toContain(':back-open="wealthOpen || notepadOpen || stashOpen"');
  expect(mainView).toContain('@back="wealthOpen = false; notepadOpen = false; stashOpen = false"');
  // The content buttons only show when neither view is open, and no longer turn into "Back".
  expect(mainView).toMatch(/<template v-if="!wealthOpen && !notepadOpen && !stashOpen">\s*<button class="wealth-access"[\s\S]*?<button class="wealth-access"[\s\S]*?<\/template>/);
  expect(mainView).not.toMatch(/wealth-access[^\n]*t\("Back"\)/);
  // The notepad hotkey still opens it.
  expect(mainView).toContain('listen("open-notepad", openNotepad)');
});
