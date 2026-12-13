import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
const digest = "PASSWORD_DIGEST";
const salt = "PASSWORD_SALT";
async function verify(password: string) {
  if (password.length > 128 || !/^[0-9a-f]{64}$/.test(digest)) return false;
  const material = await crypto.subtle.importKey(
    "raw",
    toBytes(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: toBytes(salt),
      iterations: 600000,
    },
    material,
    256,
  );
  const hex = Array.from(new Uint8Array(bits), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  return same(hex, digest);
}
const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const endpoint = Deno.env.get("SUPABASE_URL") + "/rest/v1/endnote";
const sign = (value: string) =>
  createHmac("sha256", secret)
    .update("endnote-hosted-v1:" + digest + ":" + value)
    .digest("hex");
const toBytes = (s: string) => new TextEncoder().encode(s);
function same(a: string, b: string) {
  return /^[a-f0-9]{64}$/.test(a) && timingSafeEqual(toBytes(a), toBytes(b));
}
const reply = (code: number, data: unknown = null) =>
  Response.json(data, {
    status: code,
    headers: { "Cache-Control": "private, no-store" },
  });
const failures = new Map<string, number[]>();
Deno.serve(async (req) => {
  if (
    req.method !== "POST" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply(405);
  try {
    const raw = await req.text();
    if (raw.length > 20000) return reply(413);
    const { action, payload } = JSON.parse(raw);
    const now = Date.now();
    if (action === "login") {
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
      const recent = (failures.get(ip) || []).filter((t) => now - t < 300000);
      if (recent.length >= 5) return reply(429);
      if (typeof payload !== "string" || !(await verify(payload))) {
        if (failures.size > 2000) failures.clear();
        failures.set(ip, [...recent, now]);
        return reply(401);
      }
      failures.delete(ip);
      const value = String(now + 1800000) + "." + randomUUID();
      return reply(200, { session: value + "." + sign(value) });
    }
    const token = req.headers
      .get("authorization")
      ?.match(/^Bearer (\d{13})\.([a-f0-9-]{36})\.([a-f0-9]{64})$/);
    if (
      !token ||
      Number(token[1]) <= now ||
      !same(token[3], sign(token[1] + "." + token[2]))
    )
      return reply(401);
    if (action === "logout") return reply(200);
    const headers = {
      apikey: secret,
      Authorization: "Bearer " + secret,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    };
    let res: Response;
    if (action === "list") {
      if (!Number.isSafeInteger(payload.offset) || payload.offset < 0)
        return reply(400);
      res = await fetch(
        endpoint +
          "?order=registration_number.asc&limit=500&offset=" +
          payload.offset,
        { headers },
      );
    } else if (action === "edit" || action === "delete") {
      if (
        typeof payload.id !== "string" ||
        !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(payload.id)
      )
        return reply(400);
      let body;
      if (action === "edit") {
        const fields = [
          "participantName",
          "classSection",
          "activity",
          "actDescription",
          "participation",
          "teamName",
          "teamMembers",
          "contact",
          "notes",
        ];
        if (fields.some((k) => typeof payload.entry?.[k] !== "string"))
          return reply(400);
        body = JSON.stringify(
          Object.fromEntries(
            fields.map((k) => [k, payload.entry[k].trim() || null]),
          ),
        );
      }
      res = await fetch(endpoint + "?select=id&id=eq." + payload.id, {
        method: action === "edit" ? "PATCH" : "DELETE",
        body,
        headers,
      });
    } else return reply(400);
    if (!res.ok) return reply(res.status === 409 ? 409 : 400);
    const data = await res.json();
    return action === "list"
      ? reply(200, data)
      : data.length === 1
        ? reply(200, data[0])
        : reply(404);
  } catch {
    return reply(400);
  }
});
