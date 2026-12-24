import { existsSync } from "node:fs";
import { once } from "node:events";
import { loadEnvFile } from "node:process";
import { createServer } from "vite";
import { config } from "../backend/src/config/index.js";
import { createApp, httpServer } from "../backend/src/app.js";
import { localServer } from "../frontend/vite.config.js";

export async function startLocal(env) {
  let vite, server;
  async function close() {
    await vite?.close();
    if (server?.listening) {
      const stopped = once(server, "close");
      server.close();
      server.closeAllConnections();
      await stopped;
    }
  }
  try {
    const settings = config(env);
    if (
      settings.NODE_ENV !== "development" ||
      settings.APP_ORIGIN !== "http://localhost:5173"
    )
      throw Error("Invalid configuration: APP_ORIGIN");
    // Keep secrets server-only. Never pass the server environment as client defines.
    server = httpServer(createApp(settings));
    server.listen(settings.PORT, "127.0.0.1");
    await once(server, "listening");
    vite = await createServer({
      configFile: "frontend/vite.config.js",
      server: localServer(settings.PORT),
    });
    await vite.listen();
    return { server, vite, close };
  } catch (error) {
    await close();
    throw error;
  }
}
if (import.meta.main) {
  try {
    if (existsSync(".env")) loadEnvFile();
    const { close } = await startLocal(process.env);
    console.log("Local diary at http://localhost:5173");
    for (const signal of ["SIGINT", "SIGTERM"])
      process.once(signal, () => void close());
  } catch (error) {
    console.error(
      /^Invalid configuration: [A-Z_]+$/.test(error.message)
        ? error.message
        : "Local startup failed",
    );
    process.exitCode = 1;
  }
}
