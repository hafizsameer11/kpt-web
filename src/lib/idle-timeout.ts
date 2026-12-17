/**
 * Idle session timeout for consumer web.
 * Warn at 9 minutes, logout at 10 minutes of no interaction.
 * Uses last-activity timestamps so background tabs still expire correctly.
 */
import { logout } from "@/lib/api";

const IDLE_MS = 10 * 60 * 1000;
const WARN_BEFORE_MS = 60 * 1000;

type Listener = (state: { warning: boolean; remainingMs: number }) => void;

let tickTimer: ReturnType<typeof setInterval> | null = null;
let started = false;
let warning = false;
let lastActivityAt = Date.now();
let loggingOut = false;
const listeners = new Set<Listener>();

function remainingMsNow() {
  return Math.max(0, IDLE_MS - (Date.now() - lastActivityAt));
}

function emit() {
  const remainingMs = remainingMsNow();
  listeners.forEach((l) => l({ warning, remainingMs }));
}

async function forceLogout() {
  if (loggingOut) return;
  loggingOut = true;
  warning = false;
  emit();
  try {
    await logout();
  } catch {
    /* still redirect */
  }
  if (typeof window !== "undefined") {
    window.location.assign("/login");
  }
}

function evaluate() {
  if (!started || loggingOut) return;
  const idleFor = Date.now() - lastActivityAt;
  const remaining = Math.max(0, IDLE_MS - idleFor);

  if (idleFor >= IDLE_MS) {
    warning = true;
    emit();
    void forceLogout();
    return;
  }

  const shouldWarn = idleFor >= IDLE_MS - WARN_BEFORE_MS;
  if (shouldWarn !== warning) {
    warning = shouldWarn;
  }
  emit();
  void remaining;
}

function markActivity() {
  if (!started || loggingOut) return;
  lastActivityAt = Date.now();
  if (warning) {
    warning = false;
    emit();
  }
}

function onVisibilityChange() {
  if (!started) return;
  // Returning to the tab must NOT reset idle — check whether time already expired.
  if (document.visibilityState === "visible") {
    evaluate();
  }
}

const ACTIVITY_EVENTS: (keyof WindowEventMap)[] = [
  "mousemove",
  "mousedown",
  "keydown",
  "touchstart",
  "scroll",
  "pointerdown",
];

/** Start idle monitoring once per tab (call from authenticated shell). */
export function startIdleTimeout() {
  if (typeof window === "undefined" || started) return;
  started = true;
  loggingOut = false;
  lastActivityAt = Date.now();
  warning = false;
  for (const ev of ACTIVITY_EVENTS) {
    window.addEventListener(ev, markActivity, { passive: true });
  }
  document.addEventListener("visibilitychange", onVisibilityChange);
  tickTimer = setInterval(evaluate, 1000);
  emit();
}

export function stopIdleTimeout() {
  if (!started) return;
  started = false;
  warning = false;
  loggingOut = false;
  if (tickTimer) clearInterval(tickTimer);
  tickTimer = null;
  for (const ev of ACTIVITY_EVENTS) {
    window.removeEventListener(ev, markActivity);
  }
  document.removeEventListener("visibilitychange", onVisibilityChange);
  emit();
}

export function subscribeIdleTimeout(listener: Listener) {
  listeners.add(listener);
  listener({ warning, remainingMs: remainingMsNow() });
  return () => {
    listeners.delete(listener);
  };
}

export function isIdleWarningActive() {
  return warning;
}

export function getIdleRemainingMs() {
  return remainingMsNow();
}
