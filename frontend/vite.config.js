import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

export function localServer(port = 3000) {
  const target = "http://127.0.0.1:" + port;
  return {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    cors: false,
    fs: {
      strict: true,
      allow: [
        fileURLToPath(new URL(".", import.meta.url)),
        fileURLToPath(new URL("../shared", import.meta.url)),
        fileURLToPath(new URL("../node_modules", import.meta.url)),
      ],
    },
    proxy: {
      "^/api(?:/|$)": { target, changeOrigin: false },
      "^/socket[.]io(?:/|$)": { target, changeOrigin: false, ws: true },
    },
  };
}

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  server: localServer(),
  preview: { host: "127.0.0.1", strictPort: true },
  build: { sourcemap: false },
});
