import { z } from "zod";
import {
  id,
  alias,
  phrase,
  text,
  empty,
  capacity,
  time,
  descriptor,
} from "./schemas/fields.js";
const object = z.strictObject;
const requestRef = object({ requestId: id });
const memberRef = object({ memberId: id });
const messageRef = object({ messageId: id });
const roomCapacity = object({ capacity });
const pending = object({ requestId: id, alias, expiresAt: time });
const members = z
  .array(
    object({
      memberId: id,
      alias,
      state: z.enum(["active", "locked", "disconnected"]),
      isOwner: z.boolean(),
    }),
  )
  .min(1)
  .max(10);
export const roomState = object({
  roomId: id,
  capacity,
  me: id,
  members,
  requests: z.array(pending).max(5).optional(),
});
const result = z.enum(["ACCEPTED", "REJECTED", "EXPIRED", "CANCELLED"]);
const reason = z
  .enum([
    "owner",
    "no_seat",
    "alias_taken",
    "requester",
    "logout",
    "new_phrase",
    "room_closed",
    "timeout",
  ])
  .nullable();
const joinStatus = z.discriminatedUnion("status", [
  object({ status: z.literal("NONE"), serverTime: time }),
  object({
    ...pending.shape,
    status: z.literal("PENDING"),
    serverTime: time,
    reason: z.null().optional(),
  }),
  object({
    status: result,
    requestId: id,
    alias: alias.optional(),
    reason: reason.optional(),
    expiresAt: time.optional(),
    serverTime: time,
    membershipValid: z.boolean().optional(),
  }),
]);
const sequence = { seq: z.int().positive(), sentAt: time };
function message(outgoing) {
  const base = outgoing
    ? { messageId: id, ...sequence, senderMemberId: id, alias }
    : { messageId: id };
  const attachment = outgoing ? { descriptor } : { mediaId: id };
  return z.discriminatedUnion("kind", [
    object({ ...base, kind: z.literal("text"), text }),
    object({ ...base, kind: z.literal("image"), ...attachment }),
    object({ ...base, kind: z.literal("voice"), ...attachment }),
    object({ ...base, kind: z.literal("video"), ...attachment }),
  ]);
}
/**
 * @param {z.ZodType} input
 * @param {z.ZodType} [data]
 */
function event(input, data = empty) {
  return { input, data, success: object({ ok: z.literal(true), data }) };
}
export const clientEvents = Object.freeze({
  "room:create": event(object({ alias }), object({ state: roomState, phrase })),
  "room:join-request": event(
    object({ phrase, alias }),
    object({ requestId: id, expiresAt: time }),
  ),
  "room:join-cancel": event(requestRef),
  "room:join-status": event(empty, joinStatus),
  "room:join-ack": event(requestRef),
  "room:join-decide": event(
    object({ requestId: id, decision: z.enum(["accept", "reject"]) }),
    object({ status: result }),
  ),
  "room:resume": event(
    empty,
    object({ state: z.union([roomState, z.literal("none")]) }),
  ),
  "room:set-capacity": event(roomCapacity, roomCapacity),
  "room:remove-member": event(memberRef),
  "room:transfer-owner": event(memberRef),
  "room:regenerate-phrase": event(empty, object({ phrase })),
  "room:leave": event(empty),
  "room:close": event(empty),
  "message:send": event(
    message(false),
    object({ ...sequence, status: z.literal("sent") }),
  ),
  "message:received": event(messageRef),
  "media:downloaded": event(messageRef),
  "export:start": event(requestRef),
});
const count = z.int().nonnegative();
export const serverEvents = Object.freeze({
  "room:state": roomState,
  "room:join-requested": pending,
  "room:join-cancelled": requestRef,
  "room:join-result": object({ requestId: id, status: result, reason }),
  "message:new": message(true),
  "message:status": object({
    messageId: id,
    status: z.enum([
      "sent",
      "delivered",
      "not_delivered_to_all",
      "not_delivered",
    ]),
  }),
  "media:status": object({
    messageId: id,
    downloadedCount: count,
    recipientCount: count,
    expired: z.boolean(),
  }).refine((v) => v.downloadedCount <= v.recipientCount),
  "messages:missed": object({ count: count.positive() }),
  "room:notice": object({
    noticeId: id,
    type: z.literal("export_started"),
    alias,
    time,
  }),
  "room:closed": object({
    reason: z.enum([
      "closed",
      "removed",
      "server_restart",
      "not_found",
      "left",
    ]),
  }),
  "session:locked": empty,
  "session:replaced": empty,
});
