//! Sign-in through macOS's own `ASWebAuthenticationSession` instead of the
//! in-app "Sign In" popup.
//!
//! The popup is a `WKWebView`, and macOS grants the platform authenticator only
//! to Safari, this API, and apps holding
//! `com.apple.developer.web-browser.public-key-credential` — an entitlement
//! Apple issues to browsers only. So a passkey can never complete in the popup:
//! the provider offers one, the ceremony starts, and nothing ever answers it.
//!
//! This session is Safari-backed, so passkeys work, and
//! `prefersEphemeralWebBrowserSession` starts it with no cookies — which also
//! ends the silent re-login into whichever account signed in last.
//!
//! Ported from the mobile twin (`lib.rs`), which has carried the same
//! implementation for iOS and macOS; the desktop binary never used it.

#![cfg(target_os = "macos")]
#![allow(unexpected_cfgs)]

use std::ffi::{CStr, CString};
use std::sync::atomic::{AtomicU64, AtomicUsize, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};
use std::sync::Once;

use block::ConcreteBlock;
use objc::declare::ClassDecl;
use objc::runtime::{Class, Object, BOOL, YES};
use objc::{class, msg_send, sel, sel_impl};

/// The session that is presenting, retained so it survives until its handler
/// runs. Nothing here is ARC-managed: dropping the only reference lets macOS
/// deallocate the session, and it then presents an empty window and never
/// calls back — which is what made the first sign-in work and every later one
/// hang.
static ACTIVE_SESSION: AtomicUsize = AtomicUsize::new(0);

/// When the sign-in in flight started, or 0 when none is.
///
/// macOS presents this session through the default browser, so a browser that
/// is not running has to launch first — several seconds during which the click
/// looks ignored. Every further click used to start another session, and they
/// all presented at once when the browser finally came up. One at a time.
static SESSION_STARTED_AT: AtomicU64 = AtomicU64::new(0);

/// Long enough that a real sign-in is never cut short, short enough that a
/// sign-in the user walked away from does not block the next one forever.
const SESSION_STALE_AFTER_SECS: u64 = 180;

fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|elapsed| elapsed.as_secs())
        .unwrap_or(0)
}

/// Clear the in-flight mark, but only for the session that set it. A session
/// the user abandoned reports its cancellation late, and clearing
/// unconditionally would wipe the mark belonging to the sign-in now on screen
/// — letting the next click open a second sheet, which is the pile-up this
/// guard exists to prevent.
fn finish_session(session: usize) {
    if ACTIVE_SESSION.load(Ordering::SeqCst) == session {
        SESSION_STARTED_AT.store(0, Ordering::SeqCst);
    }
}

/// Whether a sign-in started at `started` is still the one in flight at `now`.
///
/// Split out from the atomics so the window itself can be tested: the rule
/// that a sign-in blocks the next one, and the rule that an abandoned one
/// eventually stops blocking, are the whole point of the guard.
fn still_in_flight(started: u64, now: u64) -> bool {
    started != 0 && now.saturating_sub(started) < SESSION_STALE_AFTER_SECS
}

/// Whether a sign-in is already under way, and so this request should be
/// dropped rather than opening a second window.
fn sign_in_already_running() -> bool {
    still_in_flight(SESSION_STARTED_AT.load(Ordering::SeqCst), now_secs())
}

/// The window the sheet hangs off. A session with no anchor does not present.
unsafe fn presentation_window() -> *mut Object {
    let app: *mut Object = msg_send![class!(NSApplication), sharedApplication];
    let key_window: *mut Object = msg_send![app, keyWindow];
    if !key_window.is_null() {
        return key_window;
    }
    let main_window: *mut Object = msg_send![app, mainWindow];
    if !main_window.is_null() {
        return main_window;
    }
    // Neither is set while the app is in the background — which is exactly the
    // moment this runs, right after the popup closed. Without this the session
    // has no anchor and silently never presents.
    let windows: *mut Object = msg_send![app, windows];
    if !windows.is_null() {
        let count: usize = msg_send![windows, count];
        if count > 0 {
            let first: *mut Object = msg_send![windows, objectAtIndex: 0usize];
            if !first.is_null() {
                return first;
            }
        }
    }
    std::ptr::null_mut()
}

/// `ASWebAuthenticationPresentationContextProviding` has no Rust binding, so the
/// conforming class is declared at runtime. Registered once: a second
/// `ClassDecl` under the same name panics.
unsafe fn context_provider_class() -> &'static Class {
    static REGISTER: Once = Once::new();
    static mut PROVIDER: Option<&'static Class> = None;

    REGISTER.call_once(|| {
        let superclass = class!(NSObject);
        let mut decl = ClassDecl::new("IBLDesktopAuthContextProvider", superclass)
            .expect("IBLDesktopAuthContextProvider is declared once");

        extern "C" fn anchor(
            _: &Object,
            _: objc::runtime::Sel,
            _session: *mut Object,
        ) -> *mut Object {
            unsafe { presentation_window() }
        }

        decl.add_method(
            sel!(presentationAnchorForWebAuthenticationSession:),
            anchor as extern "C" fn(&Object, objc::runtime::Sel, *mut Object) -> *mut Object,
        );

        PROVIDER = Some(decl.register());
    });

    PROVIDER.expect("the provider class is registered above")
}

/// Bring the app forward once sign-in is done. Focusing the window is not
/// enough while another application is frontmost — the browser that presented
/// the session still owns the foreground, so the user is left looking at it and
/// has to find our window themselves.
pub unsafe fn bring_app_to_front() {
    // `NSApplication activateIgnoringOtherApps:` is deprecated on macOS 14 and
    // is ignored while another app owns the foreground. Asking as the running
    // application, for all its windows, is what actually raises us over the
    // browser that just finished presenting.
    let running: *mut Object = msg_send![class!(NSRunningApplication), currentApplication];
    if !running.is_null() {
        // NSApplicationActivateAllWindows | NSApplicationActivateIgnoringOtherApps
        let options: usize = 1 | 2;
        let activated: BOOL = msg_send![running, activateWithOptions: options];
        println!(
            "[ibl.ai] asked macOS to bring the app forward: {}",
            if activated == YES { "accepted" } else { "refused" }
        );
    }

    let app: *mut Object = msg_send![class!(NSApplication), sharedApplication];
    if !app.is_null() {
        let _: () = msg_send![app, activateIgnoringOtherApps: YES];
    }
}

/// What a request to sign in actually did.
///
/// "Opened" and "one was already open" are different outcomes and the caller
/// has to tell them apart: closing the popup on both leaves the person with no
/// sign-in they can see, since the one still open may be behind the app.
#[derive(Debug, PartialEq, Eq)]
pub enum Opened {
    /// The sheet is on screen.
    Presented,
    /// A sign-in was already under way; nothing new was shown.
    AlreadyOpen,
}

/// Present the sign-in sheet. `on_callback` receives the `iblai-mentor://` URL
/// the flow finishes on — the same shape the deep-link handler already takes,
/// so the caller hands it straight there.
pub fn open<F>(url: &str, on_callback: F) -> Result<Opened, String>
where
    F: Fn(String) + Send + 'static,
{
    if sign_in_already_running() {
        println!("[ibl.ai] a sign-in is already open; leaving it as the one to finish");
        return Ok(Opened::AlreadyOpen);
    }

    unsafe {
        let c_url = CString::new(url).map_err(|_| "sign-in URL is not valid text".to_string())?;
        let ns_string: *mut Object =
            msg_send![class!(NSString), stringWithUTF8String: c_url.as_ptr()];
        if ns_string.is_null() {
            return Err("could not hold the sign-in URL".to_string());
        }
        let ns_url: *mut Object = msg_send![class!(NSURL), URLWithString: ns_string];
        if ns_url.is_null() {
            return Err("the sign-in URL is not a URL macOS accepts".to_string());
        }

        let scheme = CString::new("iblai-mentor").expect("the scheme is valid text");
        let scheme_ns: *mut Object =
            msg_send![class!(NSString), stringWithUTF8String: scheme.as_ptr()];

        let session_class = Class::get("ASWebAuthenticationSession")
            .ok_or_else(|| "ASWebAuthenticationSession is unavailable".to_string())?;

        // The handler has to tell its own session from a later one, but the
        // block is built before the session exists — so it reads the identity
        // from here, which is filled in once the session has been created.
        let session_key = std::sync::Arc::new(AtomicUsize::new(0));
        let key_for_block = std::sync::Arc::clone(&session_key);
        let block = ConcreteBlock::new(move |callback_url: *mut Object, error: *mut Object| {
            if !callback_url.is_null() {
                let absolute: *mut Object = msg_send![callback_url, absoluteString];
                let c_str: *const i8 = msg_send![absolute, UTF8String];
                if !c_str.is_null() {
                    let returned = CStr::from_ptr(c_str).to_string_lossy().to_string();
                    println!("[ibl.ai] auth session returned: {}", returned);
                    finish_session(key_for_block.load(Ordering::SeqCst));
                    bring_app_to_front();
                    on_callback(returned);
                }
                finish_session(key_for_block.load(Ordering::SeqCst));
            } else {
                finish_session(key_for_block.load(Ordering::SeqCst));
                if !error.is_null() {
                // Cancelling is reported here too, so this is not only failure.
                let description: *mut Object = msg_send![error, localizedDescription];
                let c_str: *const i8 = msg_send![description, UTF8String];
                    if !c_str.is_null() {
                        println!(
                            "[ibl.ai] auth session ended without a callback: {}",
                            CStr::from_ptr(c_str).to_string_lossy()
                        );
                    }
                }
            }
        });
        let block = block.copy();

        let session: *mut Object = msg_send![session_class, alloc];
        let session: *mut Object = msg_send![
            session,
            initWithURL: ns_url
            callbackURLScheme: scheme_ns
            completionHandler: &*block
        ];
        if session.is_null() {
            return Err("macOS would not create the sign-in session".to_string());
        }

        // Ephemeral, deliberately. Sharing the browser's session would skip
        // re-entering the address, but macOS then requires the user to approve
        // "<app> wants to use <site> to sign in" every single time — a consent
        // step that cannot be suppressed, and a worse interruption than typing
        // an address. Nothing is carried in or out of this session.
        let responds: BOOL =
            msg_send![session, respondsToSelector: sel!(setPrefersEphemeralWebBrowserSession:)];
        if responds == YES {
            let _: () = msg_send![session, setPrefersEphemeralWebBrowserSession: YES];
        }

        if presentation_window().is_null() {
            ACTIVE_SESSION.store(0, Ordering::SeqCst);
            SESSION_STARTED_AT.store(0, Ordering::SeqCst);
            let _: () = msg_send![session, release];
            return Err("there is no window to show the sign-in over".to_string());
        }
        let provider: *mut Object = msg_send![context_provider_class(), new];
        if !provider.is_null() {
            let _: () = msg_send![session, setPresentationContextProvider: provider];
        }

        // Hold the session alive past this function, and drop whichever one was
        // held before: a sign-in the user abandoned is still presenting.
        let _: *mut Object = msg_send![session, retain];
        session_key.store(session as usize, Ordering::SeqCst);
        let previous = ACTIVE_SESSION.swap(session as usize, Ordering::SeqCst);
        if previous != 0 && previous != session as usize {
            let previous = previous as *mut Object;
            let _: () = msg_send![previous, cancel];
            let _: () = msg_send![previous, release];
        }

        SESSION_STARTED_AT.store(now_secs(), Ordering::SeqCst);
        let started: BOOL = msg_send![session, start];
        if started == YES {
            println!("[ibl.ai] auth session presented");
            Ok(Opened::Presented)
        } else {
            ACTIVE_SESSION.store(0, Ordering::SeqCst);
            SESSION_STARTED_AT.store(0, Ordering::SeqCst);
            let _: () = msg_send![session, release];
            Err("macOS would not present the sign-in sheet".to_string())
        }
    }
}

/// Raise a window without activating the app.
///
/// Since macOS 14 a background application is usually refused when it asks to
/// come forward, so activation alone leaves the user looking at the browser.
/// Ordering the window front is not subject to that restriction: the window
/// becomes visible again even when the app does not take focus.
pub unsafe fn raise_window(ns_window: *mut std::ffi::c_void) {
    if ns_window.is_null() {
        return;
    }
    let window = ns_window as *mut Object;
    let _: () = msg_send![window, orderFrontRegardless];
    let _: () = msg_send![window, makeKeyAndOrderFront: std::ptr::null_mut::<Object>()];
    println!("[ibl.ai] raised the app window");
}

/// Start the default browser if it is not already running, returning whether
/// it had to be launched.
///
/// Launching is synchronous, so call this off the UI thread.
///
/// The session presents through the default browser, and a cold browser opens
/// its own ordinary window as it starts. That window is created after the
/// sign-in window and lands in front of it, so the user is left looking at a
/// blank browser with the sign-in hidden behind. Launching first means the
/// sign-in window is the last one created, which is the one macOS leaves on
/// top.
pub unsafe fn ensure_default_browser_running() -> bool {
    let workspace: *mut Object = msg_send![class!(NSWorkspace), sharedWorkspace];
    if workspace.is_null() {
        return false;
    }

    let probe = CString::new("https://example.invalid").expect("probe URL is valid text");
    let probe_ns: *mut Object = msg_send![class!(NSString), stringWithUTF8String: probe.as_ptr()];
    let probe_url: *mut Object = msg_send![class!(NSURL), URLWithString: probe_ns];
    if probe_url.is_null() {
        return false;
    }

    let app_url: *mut Object = msg_send![workspace, URLForApplicationToOpenURL: probe_url];
    if app_url.is_null() {
        return false;
    }

    let bundle: *mut Object = msg_send![class!(NSBundle), bundleWithURL: app_url];
    if bundle.is_null() {
        return false;
    }
    let bundle_id: *mut Object = msg_send![bundle, bundleIdentifier];
    if bundle_id.is_null() {
        return false;
    }

    let running: *mut Object =
        msg_send![class!(NSRunningApplication), runningApplicationsWithBundleIdentifier: bundle_id];
    let count: usize = if running.is_null() {
        0
    } else {
        msg_send![running, count]
    };
    if count > 0 {
        return false;
    }

    // NSWorkspaceLaunchWithoutActivation keeps the browser behind this app
    // while it starts, so its window never takes the foreground.
    let options: usize = 0x200;
    let launched: *mut Object = msg_send![
        workspace,
        launchApplicationAtURL: app_url
        options: options
        configuration: std::ptr::null_mut::<Object>()
        error: std::ptr::null_mut::<Object>()
    ];
    let started = !launched.is_null();
    println!(
        "[ibl.ai] default browser was not running; {}",
        if started { "started it first" } else { "could not start it" }
    );
    started
}

#[cfg(test)]
mod tests {
    use super::{still_in_flight, SESSION_STALE_AFTER_SECS};

    // A browser that has yet to start collects a click per attempt, and every
    // one of them opened its own window until this held them off.
    #[test]
    fn a_sign_in_under_way_blocks_the_next_one() {
        assert!(still_in_flight(1_000, 1_000));
        assert!(still_in_flight(1_000, 1_000 + SESSION_STALE_AFTER_SECS - 1));
    }

    // A sign-in the user walked away from never reports back, so the mark has
    // to expire or it blocks every later attempt for the life of the app.
    #[test]
    fn an_abandoned_sign_in_stops_blocking() {
        assert!(!still_in_flight(1_000, 1_000 + SESSION_STALE_AFTER_SECS));
        assert!(!still_in_flight(1_000, 1_000 + SESSION_STALE_AFTER_SECS + 60));
    }

    // The two outcomes have to stay distinguishable: the caller closes the
    // popup on one and keeps it on the other, and collapsing them is what left
    // a person with no sign-in window they could see.
    #[test]
    fn opened_and_already_open_are_different_answers() {
        use super::Opened;
        assert_ne!(Opened::Presented, Opened::AlreadyOpen);
    }

    #[test]
    fn nothing_in_flight_blocks_nothing() {
        assert!(!still_in_flight(0, 5_000));
    }

    // A clock that steps backwards must not read as a sign-in from the future
    // that never expires.
    #[test]
    fn a_clock_going_backwards_does_not_wedge_it() {
        assert!(still_in_flight(5_000, 1_000));
        assert!(!still_in_flight(0, 1_000));
    }
}

/// Bring the default browser forward, so a sign-in already under way is in
/// front of the person rather than behind the app.
///
/// The sheet belongs to the browser, so this is the only way to surface it —
/// another application's windows cannot be reordered from here.
pub unsafe fn bring_browser_to_front() {
    let workspace: *mut Object = msg_send![class!(NSWorkspace), sharedWorkspace];
    if workspace.is_null() {
        return;
    }
    let probe = CString::new("https://example.invalid").expect("probe URL is valid text");
    let probe_ns: *mut Object = msg_send![class!(NSString), stringWithUTF8String: probe.as_ptr()];
    let probe_url: *mut Object = msg_send![class!(NSURL), URLWithString: probe_ns];
    if probe_url.is_null() {
        return;
    }
    let app_url: *mut Object = msg_send![workspace, URLForApplicationToOpenURL: probe_url];
    if app_url.is_null() {
        return;
    }
    let bundle: *mut Object = msg_send![class!(NSBundle), bundleWithURL: app_url];
    if bundle.is_null() {
        return;
    }
    let bundle_id: *mut Object = msg_send![bundle, bundleIdentifier];
    if bundle_id.is_null() {
        return;
    }
    let running: *mut Object =
        msg_send![class!(NSRunningApplication), runningApplicationsWithBundleIdentifier: bundle_id];
    if running.is_null() {
        return;
    }
    let count: usize = msg_send![running, count];
    if count == 0 {
        return;
    }
    let browser: *mut Object = msg_send![running, objectAtIndex: 0usize];
    if browser.is_null() {
        return;
    }
    // NSApplicationActivateAllWindows | NSApplicationActivateIgnoringOtherApps
    let options: usize = 1 | 2;
    let _: BOOL = msg_send![browser, activateWithOptions: options];
    println!("[ibl.ai] brought the browser forward to show the sign-in already open");
}
