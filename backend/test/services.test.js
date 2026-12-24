import { expect, test } from "vitest";
import mongoose from "mongoose";
import { createConnection } from "node:net";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { isolatedServices } from "./services.js";

test("V-112 dedicated authenticated database and test-only SMTP", async () => {
  const { settings, mailURL, close } = await isolatedServices();
  const client = new mongoose.mongo.MongoClient(settings.MONGODB_URI, {
    serverSelectionTimeoutMS: 3000,
  });
  try {
    if (process.platform === "win32") {
      const lines = execFileSync("netstat.exe", ["-an", "-p", "tcp"], {
        encoding: "utf8",
        windowsHide: true,
      })
        .split(/\r?\n/)
        .map((line) => line.trim().split(/\s+/));
      for (const port of [27018, 8026, 1026]) {
        const listen = lines.filter(
          (row) => row[1]?.endsWith(":" + port) && row[2]?.endsWith(":0"),
        );
        expect(listen.length).toBeGreaterThan(0);
        expect(listen.every((row) => row[1] === "127.0.0.1:" + port)).toBe(
          true,
        );
      }
    }
    await client.connect();
    expect((await client.db().command({ ping: 1 })).ok).toBe(1);
    expect(client.db().databaseName).toBe("pastel_diary_test");
    expect(await client.db().listCollections().toArray()).toEqual([]);
    await expect(
      client.db("pastel_diary").listCollections().toArray(),
    ).rejects.toMatchObject({ code: 13 });
    expect((await fetch(mailURL + "/readyz")).ok).toBe(true);
    const smtp = createConnection({
      host: settings.SMTP_HOST,
      port: settings.SMTP_PORT,
    });
    try {
      const [greeting] = await once(smtp, "data");
      expect(String(greeting)).toMatch(/^220 /);
      smtp.write("QUIT\r\n");
    } finally {
      smtp.destroy();
    }
  } finally {
    await client.close();
    await close();
  }
}, 50000);
