import { z } from "zod";
import { folds, viramas, common } from "./data.js";
import { limits } from "../limits.js";

const encoder = new TextEncoder();
export const points = (s) => [...s].length;
const validString = z.string().refine((s) => !/\p{Cs}/u.test(s), "unicode");
export const id = z.uuid();
export const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const password = validString.refine(
  (s) =>
    encoder.encode(s).length >= 1 &&
    encoder.encode(s).length <= limits.passwordBytes,
  "bytes",
);

async function uncommon(s) {
  // Lookup normalization never changes the password handed to bcrypt.
  const value = s.toLowerCase();
  if (
    /^(.)\1+$/u.test(value) ||
    /^(?:password|1234567890|qwerty|pastel[ _-]?diary)(?:[0-9!@#$]|password|qwerty)+$/u.test(
      value,
    )
  )
    return false;
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  const hex = Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
  return !common.has(hex);
}

export const newPassword = validString
  .refine((s) => points(s) >= limits.passwordMin, "minimum")
  .refine((s) => encoder.encode(s).length <= limits.passwordBytes, "bytes")
  .pipe(z.string().refine(uncommon, "common"));

export function aliasKey(value) {
  return Array.from(
    value.trim().normalize("NFKC"),
    (c) => folds.get(c) ?? c.toLowerCase(),
  ).join("");
}

function safeContext(s) {
  // Consume whole recognized emoji before evaluating format characters.
  const remaining = s.replace(/\p{RGI_Emoji}/gv, "X");
  const chars = Array.from(remaining);
  return chars.every((c, i) => {
    if (c === "\u200c" || c === "\u200d") {
      return (
        i >= 2 &&
        viramas.has(chars[i - 1].codePointAt(0)) &&
        /\p{L}/u.test(chars[i - 2]) &&
        i + 1 < chars.length &&
        /\p{L}/u.test(chars[i + 1])
      );
    }
    return !/[\p{Default_Ignorable_Code_Point}\p{Cf}\p{Cc}\p{Cs}\p{Zl}\p{Zp}]/u.test(
      c,
    );
  });
}
export const alias = z
  .string()
  .refine((s) => safeContext(s), "alias")
  .transform((s) => s.trim())
  .refine(
    (s) =>
      points(s) >= limits.aliasMin &&
      points(s) <= limits.aliasMax &&
      /[\p{L}\p{N}\p{S}\p{P}]/u.test(s),
    "alias",
  );
export const phrase = validString
  .max(100)
  .transform((s) =>
    s
      .normalize("NFKC")
      .toLowerCase()
      .trim()
      .split(/[\s-]+/),
  )
  .refine((words) => words.length === 4 && words.every(Boolean), "phrase")
  .transform((words) => words.join(" "));
export const text = validString.refine(
  (s) =>
    points(s) <= limits.text &&
    !!s.trim() &&
    !["/party-mode", "/private-mode"].includes(s.trim()),
  "text",
);
export const kind = z.enum(["image", "video", "voice"]);
export const capacity = z.union([z.literal(2), z.literal(10)]);
export const time = z.int().nonnegative();
export const empty = z.strictObject({});
export const descriptor = z
  .strictObject({
    mediaId: id,
    mime: z.enum([
      "image/jpeg",
      "image/png",
      "image/webp",
      "video/mp4",
      "video/webm",
      "audio/mp4",
      "audio/webm",
    ]),
    size: z.int().positive().max(limits.video),
    expiresAt: time,
  })
  .refine((v) => v.mime.startsWith("video/") || v.size <= limits.image);
