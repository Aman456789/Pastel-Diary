import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "../src/styles/tokens.css";
import { ProtectedBoundary } from "../src/app/App.jsx";
import { Starting } from "../src/pages/Starting.jsx";
import { Sheet } from "../src/components/common/Sheet.jsx";
import {
  Button,
  TextField,
  PasswordField,
  Banner,
} from "../src/components/common/Controls.jsx";
import { useExitKey } from "../src/app/useExitKey.js";

function Fixture() {
  const [open, setOpen] = useState(false);
  const [escaped, setEscaped] = useState(false);
  useExitKey(() => {
    setEscaped(true);
    setOpen(false);
  });
  const screen = location.search.slice(1);
  if (screen === "loading" || screen === "offline")
    return <Starting state={screen} retry={() => location.reload()} />;
  const input = '<img src=x onerror="window.leaked=true">';
  return (
    <main>
      <h1>My Journal</h1>
      <ProtectedBoundary access={null} fallback={<p>Empty</p>}>
        Protected marker
      </ProtectedBoundary>
      <Banner error>{input}</Banner>
      <Button onClick={() => setOpen(true)}>Open</Button>
      {open && (
        <Sheet title="My Journal" onClose={() => setOpen(false)}>
          <TextField label="Email" hint="Required" type="email" />
          <PasswordField label="Confirm password" autoComplete="new-password" />
        </Sheet>
      )}
      <p role="status">{escaped ? "Exit received" : "Ready"}</p>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<Fixture />);
