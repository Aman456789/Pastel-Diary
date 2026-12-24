import { z } from "zod";

export const catalogue = Object.freeze({
  VALIDATION_ERROR: [400, "Check the highlighted fields."],
  INVALID_TOKEN: [400, "This reset link is invalid or expired."],
  UNAUTHENTICATED: [401, "Please log in again."],
  INVALID_CREDENTIALS: [401, "The email or password is incorrect."],
  ORIGIN_FORBIDDEN: [403, "This request is not allowed."],
  CSRF_INVALID: [403, "Please refresh and try again."],
  FORBIDDEN: [null, "Only the room owner can do that."],
  NOT_FOUND: [404, "This item is not available."],
  EMAIL_IN_USE: [409, "This email is already in use."],
  ALREADY_IN_ROOM: [null, "You are already in a room."],
  NOT_IN_ROOM: [409, "You are no longer in this room."],
  REQUEST_PENDING: [null, "A request is already pending."],
  REQUEST_LIMIT: [null, "Please try again later."],
  REQUEST_GONE: [null, "This request is no longer available."],
  JOIN_FAILED: [null, "Unable to join this room."],
  ROOM_FULL: [null, "The room is full."],
  ALIAS_TAKEN: [null, "This alias is taken."],
  PRIVATE_MODE_BLOCKED: [null, "More than two seats are occupied."],
  SESSION_LOCKED: [423, "Unlock your diary to continue."],
  RATE_LIMITED: [429, "Please wait before trying again."],
  LENGTH_REQUIRED: [411, "A file length is required."],
  PAYLOAD_TOO_LARGE: [413, "This is too large."],
  UNSUPPORTED_MEDIA_TYPE: [415, "This file type is not supported."],
  MEDIA_EXPIRED: [410, "This attachment has expired."],
  MEDIA_BUSY: [503, "Media is busy. Try again later."],
  SERVICE_UNAVAILABLE: [503, "The service is unavailable. Try again later."],
  INTERNAL_ERROR: [500, "Something went wrong. Please try again."],
});
const code = z.enum(Object.keys(catalogue));
const retryAfter = z.int().positive().optional();
const field = z.strictObject({
  path: z.enum([
    "body",
    "email",
    "password",
    "token",
    "id",
    "kind",
    "text",
    "phrase",
    "alias",
    "requestId",
    "memberId",
    "mediaId",
    "messageId",
    "decision",
    "capacity",
    "file",
  ]),
  rule: z.enum([
    "minimum",
    "bytes",
    "common",
    "unicode",
    "alias",
    "phrase",
    "text",
    "invalid",
    "unknown",
  ]),
});
const details = { code, message: z.string().min(1), retryAfter };
export const restFailure = z.strictObject({
  error: z.strictObject({ ...details, fields: z.array(field).optional() }),
});
export const socketFailure = z.strictObject({
  ok: z.literal(false),
  error: z.strictObject(details),
});
export function failure(requested, options = {}) {
  const key = Object.hasOwn(catalogue, requested)
    ? requested
    : "INTERNAL_ERROR";
  const error = { code: key, message: catalogue[key][1] };
  if (key === "RATE_LIMITED" && options.retryAfter !== undefined)
    Object.assign(error, { retryAfter: options.retryAfter });
  if (options.socket) return socketFailure.parse({ ok: false, error });
  if (key === "VALIDATION_ERROR" && options.issues) {
    const fields = options.issues.map((issue) => {
      const path = issue.path[0];
      const candidate = { path, rule: issue.message };
      if (field.safeParse(candidate).success) return candidate;
      const rule = issue.code === "unrecognized_keys" ? "unknown" : "invalid";
      return {
        path: field.shape.path.safeParse(path).success ? path : "body",
        rule,
      };
    });
    Object.assign(error, { fields });
  }
  return restFailure.parse({ error });
}
