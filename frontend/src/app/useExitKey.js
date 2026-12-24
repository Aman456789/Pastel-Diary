import { useLayoutEffect } from "react";

export function useExitKey(exit) {
  useLayoutEffect(() => {
    if (!exit) return;
    function capture(event) {
      if (event.key !== "Escape" || event.isComposing || event.keyCode === 229)
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) exit();
    }
    window.addEventListener("keydown", capture, true);
    return () => window.removeEventListener("keydown", capture, true);
  }, [exit]);
}
