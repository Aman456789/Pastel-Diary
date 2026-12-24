import React, { useId, useLayoutEffect, useRef } from "react";
import { Button } from "./Controls.jsx";
import styles from "./Sheet.module.css";

export function Sheet({ title, children, onClose }) {
  const ref = useRef(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={styles.sheet}
      aria-labelledby={titleId}
      onCancel={(e) => e.preventDefault()}
    >
      <div className={styles.heading}>
        <h2 id={titleId}>{title}</h2>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
      {children}
    </dialog>
  );
}
