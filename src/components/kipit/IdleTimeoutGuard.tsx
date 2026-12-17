import { useEffect, useState } from "react";
import { subscribeAuth, isAuthenticated } from "@/lib/api";
import {
  startIdleTimeout,
  stopIdleTimeout,
  subscribeIdleTimeout,
} from "@/lib/idle-timeout";

/** Arms idle logout when authenticated; shows a top warning in the last minute. */
export function IdleTimeoutGuard() {
  const [authed, setAuthed] = useState(() => isAuthenticated());
  const [warning, setWarning] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);

  useEffect(() => subscribeAuth(() => setAuthed(isAuthenticated())), []);

  useEffect(() => {
    if (!authed) {
      stopIdleTimeout();
      setWarning(false);
      return;
    }
    startIdleTimeout();
    return () => stopIdleTimeout();
  }, [authed]);

  useEffect(() => {
    return subscribeIdleTimeout((s) => {
      setWarning(s.warning);
      setRemainingMs(s.remainingMs);
    });
  }, []);

  if (!warning || !authed) return null;

  const seconds = Math.max(1, Math.ceil(remainingMs / 1000));

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed inset-x-0 top-0 z-[200] border-b border-amber-300/50 bg-[#001657] px-4 py-3 text-center text-[13px] font-bold text-white shadow-lg"
    >
      You will be logged out in {seconds}s due to inactivity. Move your mouse or press a
      key to stay signed in.
    </div>
  );
}
