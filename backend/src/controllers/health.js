import { routes } from "@pastel-diary/shared/schemas/rest.js";
import { payload } from "../middleware/http.js";
import { healthLimit } from "../middleware/limits.js";

export function health(app, readiness) {
  const live = routes["API-12"];
  const ready = routes["API-13"];
  app.get(live.path, healthLimit(), payload(live), (_req, res) =>
    res.json({ status: "ok" }),
  );
  app.get(ready.path, healthLimit(), payload(ready), async (_req, res) => {
    let ok = false;
    try {
      ok =
        readiness?.indexesVerified === true &&
        (await readiness.ping()) === true &&
        readiness.indexesVerified === true;
    } catch {
      // Operational details stay out of the public response.
    }
    if (!ok) return res.status(503).json({ status: "unavailable" });
    res.json({ status: "ok" });
  });
}
