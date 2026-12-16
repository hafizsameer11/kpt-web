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
    return subscribeIdleTimeout((s) => setWarning(s.warning));
  }, []);

  if (!warning || !authed) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[60] border-b border-gold/40 bg-brand-gradient px-4 py-2.5 text-center text-[12.5px] font-bold text-primary-foreground shadow-float"
    >
      You will be logged out in about a minute due to inactivity. Move your mouse or tap
      anywhere to stay signed in.
    </div>
  );
}
