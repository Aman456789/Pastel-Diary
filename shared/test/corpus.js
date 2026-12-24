import {
  alias,
  aliasKey,
  email,
  newPassword,
  password,
  text,
  phrase,
  points,
} from "../schemas/fields.js";
import { routes } from "../schemas/rest.js";
import { clientEvents, serverEvents } from "../events.js";

export async function corpus() {
  const results = [];
  async function check(schema, value, want) {
    const { success } = await schema.safeParseAsync(value);
    results.push([want, success]);
  }
  const id = crypto.randomUUID();
  const valid = "abcde12345fghij";
  await check(newPassword, valid.slice(1), false);
  await check(newPassword, valid, true);
  await check(newPassword, "कख".repeat(12), true);
  await check(newPassword, "कख".repeat(12) + "a", false);
  await check(newPassword, "🙂X".repeat(14) + "xy", true);
  await check(newPassword, "🙂X".repeat(14) + "xyz", false);
  await check(newPassword, "password".repeat(2), false);
  await check(newPassword, "password" + "1".repeat(64), false);
  await check(newPassword, "password" + "1".repeat(63) + "z", true);
  await check(newPassword, "0".repeat(16), false);
  await check(newPassword, "a".repeat(14) + "\ud800", false);
  await check(password, "", false);
  await check(password, " ", true);
  await check(password, "a".repeat(73), false);
  await check(email, " user@Example.test ", true);
  await check(email, { $ne: null }, false);
  await check(email, "nobody", false);
  await check(phrase, " ＯＮＥ-Two  three--four ", true);
  for (const value of [
    "three words only",
    "one two three four five",
    "--a b c",
    "one two three " + "d".repeat(100),
  ])
    await check(phrase, value, false);
  for (const value of [
    " A ",
    "a".repeat(25),
    "x\u200by",
    "x\u200ey",
    "x\u2060y",
    "x\u202ay",
    "x\u2069y",
    "x\ud800y",
    "\tmoon",
    "\uFEFFXy",
    "x\u200dy",
    "x\u200cy",
    "x\u{e0061}y",
    "x\nx",
    "x\u034fy",
    "x\u200fy",
    "x\u00ady",
  ])
    await check(alias, value, false);
  for (const value of [
    " ab ",
    "a".repeat(24),
    "क्‍ष",
    "क्‌ष",
    "नीला",
    "👨‍👩‍👧‍👦",
    "🤝🏽✨",
    "❤️❤️",
    "🏴\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}",
  ])
    await check(alias, value, true);
  for (const x of ["a", "ह", "🙂"]) {
    await check(text, x.repeat(2000), true);
    await check(text, x.repeat(2001), false);
  }
  for (const value of ["", " \t\n", " /party-mode ", "/private-mode", "\udfff"])
    await check(text, value, false);
  await check(text, "<test>", true);
  for (const [s, n] of [
    ["नमस्ते", 6],
    ["👨‍👩‍👧‍👦", 7],
    ["🇮🇳", 2],
    ["👍🏽", 2],
    ["❤️", 2],
  ])
    results.push([n, points(s)]);
  const fields = { email: "a@example.test", password: valid };
  const bodies = [
    fields,
    fields,
    {},
    undefined,
    {},
    {},
    { password: valid },
    { email: fields.email },
    { password: valid, token: "x".repeat(43) },
    { kind: "image" },
    undefined,
    undefined,
    undefined,
  ];
  for (const [i, api] of Object.values(routes).entries()) {
    await check(api.body, bodies[i], true);
    await check(api.body, { ...bodies[i], userId: id }, false);
    await check(api.query, { x: "1" }, false);
    await check(api.params, i === 10 ? { id } : {}, true);
    await check(api.params, { id: "invalid" }, false);
  }
  await check(
    routes["API-09"].body,
    { password: valid, token: "x".repeat(42) },
    false,
  );
  for (const event of Object.values(clientEvents)) {
    await check(event.input, { userId: id, role: "owner" }, false);
    await check(event.success, { ok: true, data: { unexpected: 1 } }, false);
  }
  for (const schema of Object.values(serverEvents))
    await check(schema, { unknown: true }, false);
  const sample = { messageId: id, kind: "text", text: "hello" };
  for (const field of ["seq", "sentAt", "status", "senderId", "mediaId"])
    await check(
      clientEvents["message:send"].input,
      { ...sample, [field]: id },
      false,
    );
  await check(clientEvents["message:send"].input, sample, true);
  await check(
    clientEvents["message:send"].input,
    { messageId: id, kind: "voice", mediaId: id },
    true,
  );
  await check(
    clientEvents["room:set-capacity"].input,
    { capacity: "2" },
    false,
  );
  await check(clientEvents["room:set-capacity"].input, { capacity: 10 }, true);
  await check(
    clientEvents["room:join-decide"].input,
    { requestId: id, decision: "accept" },
    true,
  );
  await check(
    clientEvents["room:join-decide"].input,
    { requestId: id, decision: "allow" },
    false,
  );
  const padded = " " + valid + " ";
  results.push(
    [true, (await newPassword.parseAsync(padded)) === padded],
    ["one two three four", phrase.parse(" ＯＮＥ-Two  three--four ")],
    ["moon", aliasKey(" ＭＯＯＮ ")],
    ["strasse", aliasKey("Straße")],
    ["σ", aliasKey("ς")],
    ["user@example.test", email.parse(" user@Example.test ")],
  );
  return results;
}
