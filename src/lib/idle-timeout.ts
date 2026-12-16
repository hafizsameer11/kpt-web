/**
 * Idle session timeout for consumer web.
 * Default: warn at 9 minutes, logout at 10 minutes of no interaction.
 */
import { logout } from "@/lib/api";

const IDLE_MS = 10 * 60 * 1000;
const WARN_BEFORE_MS = 60 * 1000;

type Listener = (state: { warning: boolean; remainingMs: number }) => void;

let warnTimer: ReturnType<typeof setTimeout> | null = null;
let logoutTimer: ReturnType<typeof setTimeout> | null = null;
let started = false;
let warning = false;
const listeners = new Set<Listener>();

function emit(remainingMs: number) {
  listeners.forEach((l) => l({ warning, remainingMs }));
}

function clearTimers() {
  if (warnTimer) clearTimeout(warnTimer);
  if (logoutTimer) clearTimeout(logoutTimer);
  warnTimer = null;
  logoutTimer = null;
}

async function forceLogout() {
  warning = false;
  try {
    await logout();
  } catch {
    /* still redirect */
  }
  if (typeof window !== "undefined") {
    window.location.assign("/login");
  }
}

function arm() {
  clearTimers();
  warning = false;
  emit(IDLE_MS);
  warnTimer = setTimeout(() => {
    warning = true;
    emit(WARN_BEFORE_MS);
  }, IDLE_MS - WARN_BEFORE_MS);
  logoutTimer = setTimeout(() => {
    void forceLogout();
  }, IDLE_MS);
}

function onActivity() {
  if (!started) return;
  if (warning) {
    // User interacted during warning — cancel logout and re-arm.
  }
  arm();
}

const ACTIVITY_EVENTS: (keyof WindowEventMap)[] = [
  "mousemove",
  "mousedown",
  "keydown",
  "touchstart",
  "scroll",
  "visibilitychange",
];

/** Start idle monitoring once per tab (call from authenticated shell). */
export function startIdleTimeout() {
  if (typeof window === "undefined" || started) return;
  started = true;
  for (const ev of ACTIVITY_EVENTS) {
    window.addEventListener(ev, onActivity, { passive: true });
  }
  arm();
}

export function stopIdleTimeout() {
  if (!started) return;
  started = false;
  clearTimers();
  warning = false;
  for (const ev of ACTIVITY_EVENTS) {
    window.removeEventListener(ev, onActivity);
  }
}

export function subscribeIdleTimeout(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isIdleWarningActive() {
  return warning;
}
