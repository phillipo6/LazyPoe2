//! "Quit LazyPoe2 when Path of Exile 2 closes" (Options, off by default). Fed by the existing
//! shortcut-sync loop's game check (no poller of its own); quits through the tray's Quit path.
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};

/// How long the game must stay gone: tolerates a restart, a crash reporter or a slow relaunch.
pub const GRACE: Duration = Duration::from_secs(10);

/// What is known of the game this session.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Watch {
    /// The game has been seen running since LazyPoe2 started.
    seen: bool,
    /// When it was last noticed missing after being seen (None while it runs).
    gone_since: Option<Instant>,
    /// Its closing was already told to the main window.
    told: bool,
}

impl Watch {
    /// One observation; true when LazyPoe2 should quit now. Never before the game was seen running,
    /// never while the option is off, and only once it has stayed gone for the whole grace delay.
    pub fn observe(&mut self, enabled: bool, game_running: bool, now: Instant) -> bool {
        if game_running {
            self.seen = true;
            self.gone_since = None;
            self.told = false;
            return false;
        }
        if !self.seen {
            return false;
        }
        let since = *self.gone_since.get_or_insert(now);
        enabled && now.duration_since(since) >= GRACE
    }

    /// True once per closing of the game, after the same delay: what waited for it can open (tray.rs, `open_by_itself`).
    pub fn closed(&mut self, now: Instant) -> bool {
        let closed = !self.told && self.gone_since.is_some_and(|since| now.duration_since(since) >= GRACE);
        self.told |= closed;
        closed
    }
}

static WATCH: Mutex<Watch> = Mutex::new(Watch { seen: false, gone_since: None, told: false });

/// Called on each pass of the game check; quits like the tray's Quit when it is time.
pub fn tick(app: &AppHandle, game_running: bool) {
    let enabled = crate::settings::read(app, |s| s.quit_with_game);
    let now = Instant::now();
    let (quit, closed) = WATCH.lock().map(|mut w| (w.observe(enabled, game_running, now), w.closed(now))).unwrap_or_default();
    if quit {
        crate::log::line("Quitting: Path of Exile 2 closed.");
        app.exit(0);
    } else if closed {
        let _ = app.emit_to("main", "game-closed", ());
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn never_quits_before_the_game_was_seen() {
        let mut w = Watch::default();
        let t = Instant::now();
        assert!(!w.observe(true, false, t));
        assert!(!w.observe(true, false, t + GRACE * 10));
    }

    #[test]
    fn quits_only_after_the_grace_delay() {
        let mut w = Watch::default();
        let t = Instant::now();
        assert!(!w.observe(true, true, t));
        assert!(!w.observe(true, false, t + Duration::from_secs(1)));
        assert!(!w.observe(true, false, t + Duration::from_secs(10)));
        assert!(w.observe(true, false, t + Duration::from_secs(11)));
    }

    #[test]
    fn a_restart_within_the_grace_delay_resets_it() {
        let mut w = Watch::default();
        let t = Instant::now();
        w.observe(true, true, t);
        assert!(!w.observe(true, false, t + Duration::from_secs(1)));
        assert!(!w.observe(true, true, t + Duration::from_secs(8)));
        assert!(!w.observe(true, false, t + Duration::from_secs(12)));
        assert!(!w.observe(true, false, t + Duration::from_secs(21)));
        assert!(w.observe(true, false, t + Duration::from_secs(22)));
    }

    #[test]
    fn its_closing_is_told_once_and_not_during_a_restart() {
        let mut w = Watch::default();
        let t = Instant::now();
        let mut at = |running: bool, secs: u64| {
            let now = t + Duration::from_secs(secs);
            w.observe(false, running, now);
            w.closed(now)
        };
        // Never seen: nothing closed. Then a restart, a real closing, and a second game.
        assert!(!at(false, 0) && !at(false, 60));
        assert!(!at(true, 61) && !at(false, 62) && !at(true, 70) && !at(false, 71));
        assert!(at(false, 81) && !at(false, 82) && !at(false, 200));
        assert!(!at(true, 201) && !at(false, 202) && at(false, 212));
    }

    #[test]
    fn off_never_quits() {
        let mut w = Watch::default();
        let t = Instant::now();
        w.observe(false, true, t);
        assert!(!w.observe(false, false, t + Duration::from_secs(1)));
        assert!(!w.observe(false, false, t + Duration::from_secs(60)));
    }
}
