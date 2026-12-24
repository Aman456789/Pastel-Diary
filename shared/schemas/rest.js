import { z } from "zod";
import {
  id,
  kind,
  email,
  password,
  newPassword,
  empty,
  time,
  descriptor,
} from "./fields.js";
const object = z.strictObject;
const ok = object({ ok: z.literal(true) });
const user = object({ id: z.string().regex(/^[0-9a-f]{24}$/), email });
const csrfToken = z.string().min(1);
const session = { user, csrfToken, locked: z.literal(false) };
const healthy = object({ status: z.literal("ok") });
const noBody = z.undefined();
function route(method, path, body, status, result, params = empty) {
  return { method, path, body, status, result, params, query: empty };
}
export const routes = Object.freeze({
  "API-01": route(
    "POST",
    "/api/auth/register",
    object({ email, password: newPassword }),
    201,
    ok,
  ),
  "API-02": route(
    "POST",
    "/api/auth/login",
    object({ email, password }),
    200,
    object(session),
  ),
  "API-03": route("POST", "/api/auth/logout", empty.optional(), 204, noBody),
  "API-04": route(
    "GET",
    "/api/auth/me",
    noBody,
    200,
    object({ ...session, locked: z.boolean(), lockAt: time }),
  ),
  "API-05": route(
    "POST",
    "/api/auth/activity",
    empty,
    200,
    object({ lockAt: time }),
  ),
  "API-06": route("POST", "/api/auth/lock", empty, 204, noBody),
  "API-07": route(
    "POST",
    "/api/auth/unlock",
    object({ password }),
    200,
    object({ locked: z.literal(false), lockAt: time }),
  ),
  "API-08": route(
    "POST",
    "/api/auth/password/forgot",
    object({ email }),
    202,
    ok,
  ),
  "API-09": route(
    "POST",
    "/api/auth/password/reset",
    object({
      token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
      password: newPassword,
    }),
    204,
    noBody,
  ),
  "API-10": route("POST", "/api/media", object({ kind }), 201, descriptor),
  "API-11": route(
    "GET",
    "/api/media/:id",
    noBody,
    200,
    z.instanceof(Uint8Array),
    object({ id }),
  ),
  "API-12": route("GET", "/api/health", noBody, 200, healthy),
  "API-13": {
    ...route("GET", "/api/health/ready", noBody, 200, healthy),
    unavailable: object({ status: z.literal("unavailable") }),
  },
});
