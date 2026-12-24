import { vi, expect, test } from "vitest";
import { Writable } from "node:stream";
import { once } from "node:events";
import { connect } from "node:net";
import { createApp, httpServer } from "../src/app.js";
import request from "supertest";

vi.mock("node:crypto", async (importOriginal) => ({
  ...(await importOriginal()),
  randomUUID: () => "00000000-0000-4000-8000-000000000001",
}));
const settings = {
  APP_ORIGIN: "http://localhost:5173",
  TRUST_PROXY: 0,
  NODE_ENV: "test",
};

test("V-131 fake time and request IDs confined to this suite", async () => {
  const logs = [];
  const destination = new Writable({
    write(chunk, _, done) {
      logs.push(JSON.parse(String(chunk)));
      done();
    },
  });
  vi.useFakeTimers({ toFake: ["Date"], now: 1000000 });
  try {
    const result = await request(createApp(settings, { destination }))
      .get("/api/health")
      .expect(200);
    expect(logs[0].time).toBe(1000000);
    expect(logs[0].requestId).toBe("00000000-0000-4000-8000-000000000001");
    expect(result.headers["x-request-id"]).toBe(logs[0].requestId);
  } finally {
    vi.useRealTimers();
  }
});

test("SEC-API-06 incomplete local request hits the configured header deadline", async () => {
  const server = httpServer(createApp(settings));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const client = connect(server.address().port, "127.0.0.1");
  try {
    await once(client, "connect");
    client.write("GET /api/health HTTP/1.1\r\nHost: localhost\r\n");
    const [response] = await once(client, "data", {
      signal: AbortSignal.timeout(14000),
    });
    expect(String(response)).toContain("408 Request Timeout");
  } finally {
    client.destroy();
    server.close();
    server.closeAllConnections();
  }
}, 18000);
