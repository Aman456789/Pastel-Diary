import React, { useId, useState } from "react";
import { CircleAlert, Eye, EyeOff, Info, LoaderCircle } from "lucide-react";
import styles from "./Controls.module.css";

/** @param {React.ButtonHTMLAttributes<HTMLButtonElement> & {variant?:string,busy?:boolean,busyLabel?:string}} props */
export function Button({
  variant = "primary",
  busy = false,
  busyLabel = "Working…",
  disabled = false,
  type = "button",
  children,
  ...props
}) {
  return (
    <button
      {...props}
      type={type}
      className={[styles.button, styles[variant]].filter(Boolean).join(" ")}
      disabled={disabled || busy}
      aria-busy={busy}
    >
      {busy ? (
        <>
          <LoaderCircle
            className={styles.spinner}
            aria-hidden="true"
            size={20}
          />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}
export function IconButton({ label, icon: Icon, ...props }) {
  return (
    <button type="button" {...props} className={styles.icon} aria-label={label}>
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}
export function TextField({
  label,
  error = "",
  hint = "",
  action = null,
  ...props
}) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.input}>
        <input
          {...props}
          id={id}
          aria-invalid={!!error}
          aria-describedby={error || hint ? id + "-note" : undefined}
        />
        {action}
      </div>
      {(error || hint) && (
        <span
          id={id + "-note"}
          className={error ? styles.error : styles.hint}
          role={error ? "alert" : undefined}
        >
          {error && <CircleAlert size={20} aria-hidden="true" />}
          {error || hint}
        </span>
      )}
    </div>
  );
}
export function PasswordField({
  label = "Password",
  autoComplete = "current-password",
  ...props
}) {
  const [shown, show] = useState(false);
  return (
    <TextField
      {...props}
      label={label}
      type={shown ? "text" : "password"}
      autoComplete={autoComplete}
      spellCheck={false}
      action={
        <IconButton
          label={(shown ? "Hide " : "Show ") + label.toLowerCase()}
          icon={shown ? EyeOff : Eye}
          onClick={() => show(!shown)}
        />
      }
    />
  );
}
export function Banner({ error = false, children }) {
  const Icon = error ? CircleAlert : Info;
  return (
    <div role={error ? "alert" : "status"} className={styles.banner}>
      <Icon size={20} aria-hidden="true" />
      {children}
    </div>
  );
}
export function Skeleton() {
  return <span className={styles.skeleton} aria-hidden="true" />;
}
