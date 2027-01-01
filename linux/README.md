# LazyPoe2 on Linux

A wrapper around [LazyPoe2](https://github.com/andyanthoine/LazyPoe2), which is made for Windows.
Everything about Linux is in this folder, but the main `README.md` and
`.github/workflows/linux-*.yml` (GitHub only takes workflows from there); every other file is
upstream's, unchanged. It isn't meant to be merged there: please report Linux problems here, not to upstream's author.

## Install

The [releases](https://github.com/phillipo6/LazyPoe2/releases) have a `.deb` (Debian 12, Ubuntu 22.04
and newer), an `.rpm` (Fedora, openSUSE), a `.pkg.tar.zst` (Arch) and an `.AppImage` (others), for
x86_64. There is no Flatpak: its sandbox keeps out what the overlay needs (KWin, the input devices,
Spectacle).

## Build and run

You need Rust, Node.js, Tauri's Linux libraries (<https://v2.tauri.app/start/prerequisites/>),
and `gtk-layer-shell`. The first build downloads the models of the screen reading (31 MB,
`linux/models.sh`).

```sh
linux/build.sh                       # the program: linux/target/release/lazy-poe2
```

To develop: `linux/models.sh` once, then `cd linux && ../node_modules/.bin/tauri dev`.

## Get a new upstream version

```sh
linux/update.sh        # merges origin/main (or: linux/update.sh origin/beta, linux/update.sh v0.3.46)
```

It merges, checks that nothing outside this folder differs from upstream, brings upstream's version
and dependencies into `linux/Cargo.toml` (`sync.mjs`), then builds and runs all the Rust tests.
Commit what it changed in `linux/`.

### Automatically

`.github/workflows/linux-update.yml` does this every 6 hours when upstream has a new release, and pushes
the result to `main` if it builds and passes the tests, with its release tag (`linux-v0.3.46-1`). The
packages are then built, tried and published as below; the release links to upstream's. A version that
`main` already has but that was never tagged is tagged too. If the update fails, nothing is pushed and an
issue has the log; that release is tried again once the issue is closed, or with
`gh workflow run linux-update.yml --repo phillipo6/LazyPoe2`. If the packages fail after the tag, there is
no release: run the failed jobs of "Linux packages" again, or fix it and tag `-2`.

It needs issues turned on, and a key that may push:

```sh
gh repo edit phillipo6/LazyPoe2 --enable-issues
ssh-keygen -t ed25519 -N "" -C "LazyPoe2 updates" -f ~/.ssh/lazypoe2-update
gh repo deploy-key add ~/.ssh/lazypoe2-update.pub --allow-write --title "Linux update" --repo phillipo6/LazyPoe2
gh secret set UPDATE_DEPLOY_KEY --repo phillipo6/LazyPoe2 < ~/.ssh/lazypoe2-update
```

## Publish a release

New upstream versions are published by themselves (above). By hand, for a change of our own:

```sh
git push fork main
git tag linux-v0.3.46-2 && git push fork linux-v0.3.46-2   # builds, tries and publishes the packages
```

A push to `main` alone builds nothing. To build and try the packages without publishing them:
`gh workflow run linux-packages.yml --repo phillipo6/LazyPoe2`.

The tag is upstream's version, which must be the one in `linux/Cargo.toml`, then our own count for it:
`-2` for a second release of the same version. The workflow runs the tests, builds on Ubuntu 22.04 (what
is built there runs on newer systems too), installs and starts each package in containers of seven
distributions, and only then publishes. The steps are the scripts in `packaging/`, which also run in
a local container.

### The key of the updates

The app only installs an update signed with the key whose public half is
`crates/tauri-plugin-updater/update.pub`. The release signs the packages with the private half, the
secret `UPDATE_SIGNING_KEY`, and stops if it is missing or another one:

```sh
gh secret set UPDATE_SIGNING_KEY --repo phillipo6/LazyPoe2 < ~/.config/lazypoe2-release/update.key
```

Keep a copy of `update.key` somewhere safe, and never in the repository: GitHub doesn't give a secret
back, and without the key the installed copies take no update any more (each must be installed by hand
once). To replace it: `node_modules/.bin/tauri signer generate`, then its public half in `update.pub`.

To try an update before there is one, build a package with `LAZYPOE2_UPDATE_LIST=http://…/latest.json`.

### The AUR

Off for now: the AUR takes no new accounts (December 2026). Once it does, releases also go there as
`lazypoe2-bin`, after this:

1. Make an account on <https://aur.archlinux.org>, and a key for this alone:
   `ssh-keygen -t ed25519 -N "" -C "LazyPoe2 releases" -f ~/.ssh/aur-lazypoe2`
2. Put `~/.ssh/aur-lazypoe2.pub` in the account's settings, "SSH Public Key".
3. `gh secret set AUR_SSH_KEY --repo phillipo6/LazyPoe2 < ~/.ssh/aur-lazypoe2`
4. `gh variable set AUR_PUBLISH --body true --repo phillipo6/LazyPoe2`

The next release then publishes it.

## When an update doesn't compile

Upstream then uses a Windows call it didn't use before. The compiler names it; add it to the
stand-in it belongs to, with the signature of the real crate:

| Upstream uses | Here |
| --- | --- |
| `windows`, `windows-future` | `crates/windows`, `crates/windows-future` |
| `clipboard-win` | `crates/clipboard-win` |
| `tauri` (`hwnd()`, windows over the game) | `crates/tauri`, the rest is Tauri's own |
| `tauri-plugin-global-shortcut` | `crates/tauri-plugin-global-shortcut` |
| `tauri-plugin-updater` | `crates/tauri-plugin-updater` |

`web/reader.ts` stands in for `src/wealth/reader.ts` in the same way (`vite.config.ts` swaps it): it
calls upstream's, then reads more of the Currency tab's counts and empty cells in a 1440 px high game.
Everything else in upstream's file is passed on as it is.
If upstream's own reader reads them all one day, delete it.

`web/compact.ts` makes the downloaded mod data small enough for WebKit's local storage: it watches what is
saved, whatever upstream's code for it. `vite.config.ts` starts it with the app.

When upstream moves what these two stand on, the build warns and goes on without them.

A new Windows-only dependency needs a new stand-in, and its name in `STAND_INS` in `sync.mjs`.

One of upstream's tests is left out here, in `update.sh` and `linux-packages.yml`: its last line needs Windows'
paths. Take it back in if upstream changes it.

What compiles can still behave differently: a call that is there but asked something new (another
registry value, another window title) answers "not found". Try the new features after an update.

## How it works

`linux/Cargo.toml` compiles `../src-tauri/src/lib.rs` as it is, but gives it stand-ins under the
names of the Windows-only crates. They translate the Windows calls to `crates/platform`, which does
the work and knows nothing of upstream. It has two modes, chosen at start:

- **KDE** (Plasma on Wayland): KWin scripts for the shortcuts, the game's window and the mouse;
  layer-shell windows over the game; uinput for the key presses; Klipper; Spectacle for the
  screenshots.
- **X11** (everywhere else, through XWayland on Wayland): the game must run through XWayland too,
  which is Proton's default.

The screen reading (`crates/platform/src/ocr.rs`) is PaddleOCR's PP-OCRv6 small models, run on four
processor threads by `rten`: made for text in scenes, where Tesseract, made for pages, misses most
lines without a dark box behind them.

`LAZYPOE2_BACKEND=kde` or `x11` forces one. The mode, and what doesn't work and why, is in the app's
log, on the lines with `[linux]`.

## What differs from Windows

- KDE mode: the overlay can't be dragged.
- KDE mode: the key that keeps the overlay open, closing it by clicking outside, and mouse buttons
  as shortcuts need to read the input devices: `sudo usermod -aG input $USER`, then log in again.
  Any program you run can then read your keyboard. Keys are taken as on a US keyboard there, and a
  mouse button used as a shortcut also reaches the game.
- KDE mode: the item copy is pressed through XWayland when the game runs there (Proton's default).
  KDE asks once whether LazyPoe2 may control the input; to allow it for good, put
  `XwaylandEisNoPromptApps=lazy-poe2` under `[Xwayland]` in `~/.config/kwinrc`. For a game run as a
  native Wayland client it needs write access to `/dev/uinput`, and Alt must be let go quickly.
- The colours on the game's tooltip while Alt is held need a desktop that draws see-through windows
  (a compositing manager, on X11), and in KDE mode the input devices too (above). KDE mode takes its
  screenshot with Spectacle, so they come later than on Windows.
- The button of a gem's price beside the Runeshape list: the game gets the click too, since neither X11 nor
  Wayland lets a left click be kept from it. KDE mode needs the input devices for it (above).
- The colours on the tooltip work in English, French and Spanish: the text recognition here isn't used for
  Russian, Korean or Chinese.
- Wealth needs a game from 1080 to 2880 pixels high, after the screen's scaling.
- The trade site's login (travel to a hideout, off by default) is encrypted with a key kept in
  `~/.local/share/lazypoe2-secret/`, readable by you alone, instead of by Windows.
- "Check for updates" looks at this fork's releases. A package is installed by the distribution's
  package manager, after asking for the password; an AppImage replaces itself. A program you built
  yourself doesn't update: use `linux/update.sh`.
