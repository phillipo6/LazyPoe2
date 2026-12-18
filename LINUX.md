# LazyPoe2 on Linux

LazyPoe2 runs natively on Linux, with the game on Steam (Proton) or under Wine. Wayland gives an
app no standard way to see other windows, the cursor or the keyboard, so LazyPoe2 asks the desktop
itself, through one of three backends chosen when it starts:

| Backend | Used when | The game |
|---|---|---|
| **Hyprland** | `HYPRLAND_INSTANCE_SIGNATURE` is set (Hyprland 0.55 or later, the versions with the Lua config) | XWayland (Proton's default) or Wine |
| **KDE** | KDE Plasma on Wayland, with `gtk-layer-shell` installed | a native Wayland window (`PROTON_ENABLE_WAYLAND=1`, for HDR and the real resolution) or XWayland |
| **X11** | anything else | an X11 window (Proton's default; XWayland on a Wayland desktop), not `PROTON_ENABLE_WAYLAND=1` |

`LAZYPOE2_BACKEND=hyprland`, `kde` or `x11` forces one. *Options → About → Copy diagnostic info*
says which backend runs and what it found.

## Install what it needs

The [Tauri prerequisites](https://tauri.app/start/prerequisites/#linux) (WebKitGTK 4.1,
libayatana-appindicator…), libxtst, and:

- **Hyprland, KDE:** `gtk-layer-shell`. The overlay is then a layer-shell surface: above the
  fullscreen game, and clicked without taking the keyboard from it. Without it (Hyprland only) the
  overlay is a normal window, and clicking it takes the focus from the game (which closes it).
- **Screen read** (Alt + B, experimental): `tesseract` and its English data (`tesseract-data-eng`
  on Arch, `tesseract-ocr-eng` on Debian/Ubuntu; add the French data for French). Hyprland also
  needs `grim`; KDE uses Spectacle.

Arch, Hyprland:

```sh
sudo pacman -S --needed webkit2gtk-4.1 gtk-layer-shell libayatana-appindicator xorg-xwayland grim tesseract tesseract-data-eng
```

### KDE

- The item copy (Ctrl + C) is pressed by a virtual keyboard: your user needs write access to
  `/dev/uinput` (many distributions give it to the logged-in user; else a udev rule or group).
- Optional: in the `input` group (`sudo usermod -aG input $USER`, then log in again), LazyPoe2 can
  also see held keys and mouse buttons: the keep-open key (Alt), a click outside the overlay
  closing it, dragging the overlay, and mouse buttons as shortcuts. Without it, close the overlay
  by moving the mouse away, with Escape or its close button. Note that any program of your user
  can then read the keyboard.

### X11

LazyPoe2 puts its own windows on the game's X server (it sets `GDK_BACKEND=x11` itself), so the
overlay can sit over the game without taking its focus. Under a Wayland desktop, the hot corner
and the "open the window" key only react while an X11 window is in front or under the mouse; some
tiling compositors need a rule to keep the `LazyPoe2 Overlay` windows floating and above.

## Build and run

You need Rust (`rustup`, or `mise use -g rust@stable`) and Node.js.

```sh
npm ci
npm run tauri build                  # a .deb, an .rpm and an AppImage
npx tauri build --no-bundle          # or just the app: src-tauri/target/release/lazy-poe2
```

For development: `npx tauri dev`.

The app starts in the tray. Start the game, hover an item and press **Alt + V**.

## How it works

Everything Windows gives the app through Win32, each backend gets another way
(`src-tauri/src/linux/`):

| Windows | Hyprland | KDE | X11 |
|---|---|---|---|
| `FindWindow("Path of Exile 2")`, `GetForegroundWindow` | the window of class `steam_app_2694490` (Proton), or an XWayland window titled `Path of Exile 2` (Wine), through Hyprland's IPC socket (Lua in the compositor) | a KWin script, loaded through KWin's scripting interface, reports the game's place, whether it's in front, the cursor and the screens over D-Bus (never another window's title) | `_NET_CLIENT_LIST`, the window's title or Proton class, the X input focus |
| `GetCursorPos`, `GetAsyncKeyState` | `hl.get_cursor_pos()`, `hl.is_key_down()`; mouse buttons through non-consuming bindings | the KWin script; keys from `/dev/input` (in the `input` group) | `QueryPointer`, `QueryKeymap` |
| `RegisterHotKey` (only while the game is in front) | `hl.bind()` / `hl.unbind()`; each binding sends a custom event back | a second KWin script registers the shortcuts, unloaded when they're not active | X key grabs (the global-shortcut plugin), X button grabs |
| `SendInput` Ctrl + C | `hl.dsp.send_key_state` to the game window | a uinput virtual keyboard | XTest |
| `GetClipboardSequenceNumber` | XFixes clipboard owner changes (the game runs under XWayland) | Klipper's new entries (it leaves out a copy of the same text: then the clipboard is read anyway, once) | XFixes |
| `WS_EX_NOACTIVATE`, `HWND_TOPMOST`, `SetWindowPos` | layer-shell surfaces (below); without gtk-layer-shell, window rules and `hl.dsp.window.move` / `resize` | layer-shell surfaces | an unfocusable window kept above |
| dragging the overlay (the page moves its window) | the app moves it with the cursor until the button is released (a Wayland page can't move its window) | the same (needs the `input` group) | the same |
| Windows OCR | `grim` + `tesseract` | Spectacle + `tesseract` | the game window's own pixels + `tesseract` |
| DPAPI (trade-site login) | a file only your user can read (mode 600), not encrypted | the same | the same |

The Hyprland key bindings are written without spaces (`ALT+code:55`), so removing them never
removes a binding of your own (`ALT + V`). They're removed when the app quits, and made again
after a Hyprland config reload. KDE: the KWin scripts and shortcuts are removed when the app quits
(also on SIGTERM or SIGINT).

GGG's rules still hold: one key press = one action in the game (the item copy), the clipboard read
once per key press, no game memory, no network traffic.

## Overlay drawing (Hyprland, KDE)

Each overlay window is one transparent layer surface over the game's monitor, mapped once and
never moved, resized or unmapped: the page moves inside it (GTK margins), and only the page takes
the mouse (input region). Moving or remapping the surface itself left WebKit not drawing the page
after a while.

WebKit's accelerated compositing stays on. Without it (`WEBKIT_DISABLE_COMPOSITING_MODE=1`), a page
that changes size, as it does for nearly every item checked, is only repainted where its content
changes: the overlay shows a few icons or a hovered button and is otherwise invisible.

On NVIDIA, WebKitGTK's DMA-BUF renderer ends the app (Wayland protocol error 71) or shows nothing.
From WebKitGTK 2.54, the usual way round it (`WEBKIT_DISABLE_DMABUF_RENDERER=1`) sends each frame
with only what changed in it, and a transparent window then shows only a hovered line: the overlay
vanished as soon as the mouse went over it. `main.rs` sets `WEBKIT_DMABUF_RENDERER_FORCE_SHM=1`
instead (WebKitGTK 2.44 and later; whole frames, through shared memory), and the old variable on
older WebKitGTK. Either variable set by the user wins.

Test hooks (Hyprland, only with `LAZYPOE2_TEST=<file>` set): Hyprland custom events
`lazypoe2>>test>>drag|pin|resize|nudge|poke|where` (`where` writes the page's rectangle to the
file; `poke` outlines a button from inside the page, a small repaint as a hover makes). Check
items of different sizes: one item over and over never shows the bug above.

## Known gaps

- **Tried in the game:** Hyprland on Arch (Omarchy), Hyprland 0.56.2, NVIDIA RTX 4080,
  WebKitGTK 2.54, the game under Proton, fullscreen: the mod check, the overlay over the game,
  dragging and pinning it work there. KDE Plasma Wayland and X11: please report how it goes.
- Hyprland: holding Alt (the keep-open key) to keep the overlay open while moving away, and
  mouse-button shortcuts, are untested.
- KDE: without the `input` group, no keep-open key, no click-outside closing, no dragging and no
  mouse-button shortcuts; Wayland lets no app take a click from another, so a mouse-button
  shortcut's click also reaches the game.
- X11: XWayland only reports the cursor and keys while an X11 window is under the mouse or in front.
- The overlay can't be resized from its edges on Hyprland and KDE (layer-shell surfaces have no
  window frame).
- The screen read (tesseract) is less tested than Windows' OCR.
- Some texts in the app still say "Windows" (Start with Windows, Windows OCR…).
- Updates: there are no Linux builds in the releases, so the update check finds none.

## Troubleshooting

- *Options → About → Copy diagnostic info* says which backend runs and what it found.
- *Options → About → Record a problem* writes every key, focus change and copy to its report, as
  on Windows.
- The log: `~/.local/share/com.lazypoe2.app/logs/lazypoe2.log`.
- Hyprland: `hyprctl binds` lists the app's bindings (dispatcher `__lua`) while the game is in front.
