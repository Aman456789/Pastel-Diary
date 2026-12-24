import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    fileParallelism: false,
    include: [
      "e2e/**/*.test.js",
      "backend/test/**/*.test.js",
      "shared/test/**/*.test.js",
      "frontend/test/**/*.test.js",
    ],
    testTimeout: 15000,
    coverage: {
      provider: "v8",
      include: ["backend/src/**/*.js", "shared/*.js", "shared/schemas/*.js"],
      reporter: ["text", "json-summary"],
      thresholds: {
        "backend/src/services/{authService,sessionService,resetService}.js": {
          lines: 80,
        },
        "backend/src/realtime/**/*.js": { lines: 80 },
      },
    },
  },
});
