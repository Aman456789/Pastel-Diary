import { createServer } from "node:http";
import { once } from "node:events";
import { chromium } from "@playwright/test";
import { Server } from "socket.io";
import { io as client } from "socket.io-client";
import { limits } from "@pastel-diary/shared/limits.js";
import { test, expect } from "vitest";
import { createServer as createVite } from "vite";
import { localServer } from "../../frontend/vite.config.js";

test("V-112 actual browser Origin survives POST, polling and upgrade through Vite", async () => {
  const api = createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end("<!doctype html><title>Loopback test</title>");
  });
  const io = new Server(api, { maxHttpBufferSize: limits.payload });
  const seen = [];
  const capture = (req) =>
    seen.push([
      req.method,
      req.headers.origin,
      req.headers["sec-fetch-site"],
      new URL(req.url, "http://localhost").searchParams.get("transport"),
    ]);
  api.prependListener("request", capture);
  api.prependListener("upgrade", capture);
  api.listen(0, "127.0.0.1");
  await once(api, "listening");
  let browser, vite;
  try {
    vite = await createVite({
      configFile: false,
      server: { ...localServer(api.address().port), hmr: false },
      optimizeDeps: { noDiscovery: true },
      appType: "custom",
    });
    await vite.listen();
    expect(vite.httpServer.address().address).toBe("127.0.0.1");
    browser = await chromium.launch({
      channel: process.env.CI ? undefined : "chrome",
      headless: true,
    });
    const page = await browser.newPage();
    const origin = "http://localhost:5173";
    await page.goto(origin + "/api/health");
    await page.addScriptTag({ url: "/socket.io/socket.io.js" });
    await page.evaluate(async () => {
      await fetch("/api/auth/login", { method: "POST" });
      await new Promise((resolve, reject) => {
        const socket = window.io({
          transports: ["polling", "websocket"],
          reconnection: false,
        });
        const timer = setTimeout(() => reject(Error("Upgrade timeout")), 6000);
        socket.io.engine.on("upgrade", () => {
          clearTimeout(timer);
          socket.close();
          resolve(true);
        });
        socket.on("connect_error", reject);
      });
    });
    expect(seen).toEqual(
      expect.arrayContaining([
        ["POST", origin, "same-origin", null],
        ["POST", origin, "same-origin", "polling"],
      ]),
    );
    expect(
      seen.some(
        ([method, value, , transport]) =>
          method === "GET" && value === origin && transport === "websocket",
      ),
      JSON.stringify(seen),
    ).toBe(true);
    expect(
      seen.some(
        ([method, , , transport]) =>
          method === "GET" && transport === "polling",
      ),
    ).toBe(true);
    for (const [method, value, site, transport] of seen) {
      if (method === "POST" || transport === "websocket" || value !== undefined)
        expect(value).toBe(origin);
      else if (transport === "polling") expect(site).toBe("same-origin");
    }
  } finally {
    await browser?.close();
    await vite?.close();
    await io.close();
  }
}, 30000);
test.each(["polling", "websocket"])(
  "SEC-T-16 %s fixture enforces the 16 KiB packet cap",
  async (transport) => {
    const api = createServer();
    const io = new Server(api, { maxHttpBufferSize: limits.payload });
    let received = 0;
    io.on("connection", (socket) => {
      socket.on("test:boundary", (_value, ack) => {
        received++;
        ack(true);
      });
    });
    api.listen(0, "127.0.0.1");
    await once(api, "listening");
    const socket = client("http://127.0.0.1:" + api.address().port, {
      transports: [transport],
      reconnection: false,
      autoConnect: false,
    });
    try {
      const connected = once(socket, "connect", {
        signal: AbortSignal.timeout(5000),
      });
      socket.connect();
      await connected;
      expect(
        await socket
          .timeout(3000)
          .emitWithAck("test:boundary", "a".repeat(16000)),
      ).toBe(true);
      const closed = once(socket, "disconnect", {
        signal: AbortSignal.timeout(5000),
      });
      socket.emit("test:boundary", "b".repeat(17408), () => {});
      await closed;
      expect(received).toBe(1);
    } finally {
      socket.close();
      await io.close();
    }
  },
);
