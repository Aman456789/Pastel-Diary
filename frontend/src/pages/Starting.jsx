import React from "react";
import { BookOpen, RefreshCw, WifiOff } from "lucide-react";
import { Button, Skeleton } from "../components/common/Controls.jsx";
import { ThemeButton } from "../app/Theme.jsx";
import styles from "./Starting.module.css";

export function Starting({ state, retry }) {
  const busy = state === "loading";
  const offline = state === "offline";
  const Icon = offline ? WifiOff : BookOpen;
  return (
    <main className={styles.paper}>
      <div className={styles.tools}>
        <ThemeButton />
      </div>
      <section aria-live="polite" className={styles.copy}>
        <div className={styles.mark}>
          <Icon size={20} aria-hidden="true" />
        </div>
        <h1>
          {busy
            ? "Starting your diary…"
            : offline
              ? "You are offline"
              : state === "unavailable"
                ? "Your diary isn’t ready yet"
                : "Server cannot be reached"}
        </h1>
        {busy ? (
          <div aria-label="Loading" role="status">
            <Skeleton />
          </div>
        ) : (
          <>
            <p>
              {offline
                ? "Connect to the internet, then try again."
                : state === "unavailable"
                  ? "The server is still starting. Please try again shortly."
                  : "Check your connection and try again."}
            </p>
            <Button onClick={retry}>
              <RefreshCw size={20} aria-hidden="true" />
              Retry
            </Button>
          </>
        )}
      </section>
    </main>
  );
}
