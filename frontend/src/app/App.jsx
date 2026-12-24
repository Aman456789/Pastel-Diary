import React, { useEffect, useState } from "react";
import { Starting } from "../pages/Starting.jsx";

export function ProtectedBoundary({ access, children, fallback }) {
  if (
    access?.verified !== true ||
    access.locked !== false ||
    access.revoked !== false ||
    !Number.isFinite(access.expiresAt) ||
    access.expiresAt <= Date.now()
  )
    return fallback;
  return children;
}

export function App() {
  const [state, setState] = useState("loading");
  const [attempt, refresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function check() {
      try {
        const response = await fetch("/api/health/ready", {
          cache: "no-store",
          credentials: "omit",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(6000),
          ]),
        });
        const data = await response.json();
        if (!controller.signal.aborted) {
          // A readiness probe cannot grant access. Session routing lands after G1.
          setState(
            (response.ok && data?.status === "ok") || response.status === 503
              ? "unavailable"
              : "error",
          );
        }
      } catch {
        if (!controller.signal.aborted)
          setState(navigator.onLine ? "error" : "offline");
      }
    }
    if (navigator.onLine) void check();
    else setState("offline");
    return () => controller.abort();
  }, [attempt]);
  return (
    <ProtectedBoundary
      access={null}
      fallback={
        <Starting
          state={state}
          retry={() => {
            setState("loading");
            refresh((n) => n + 1);
          }}
        />
      }
    >
      {null}
    </ProtectedBoundary>
  );
}
