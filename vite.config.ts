import tailwind from "@tailwindcss/vite";
import { loadEnv, type Connect, type Plugin } from "vite";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
function gateway(): Plugin {
  const env = loadEnv("development", process.cwd(), "");
  const sessions = new Map<string, number>();
  let failures: number[] = [];
  function attach(server: { middlewares: Connect.Server }) {
    server.middlewares.use("/api/organizer", async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Type", "application/json");
      function reply(status: number, value: unknown = null) {
        res.statusCode = status;
        res.end(JSON.stringify(value));
      }
      const host = req.headers.host || "";
      if (
        req.method !== "POST" ||
        !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
          req.socket.remoteAddress || "",
        ) ||
        !/^(localhost|127\.0\.0\.1):\d+$/.test(host) ||
        req.headers.origin !== "http://" + host ||
        req.headers["content-type"] !== "application/json"
      )
        return reply(403);
      try {
        let raw = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 20000) return reply(413);
        }
        const { action, payload } = JSON.parse(raw);
        const now = Date.now();
        for (const [key, end] of sessions) if (end <= now) sessions.delete(key);
        if (action === "login") {
          failures = failures.filter((t) => now - t < 300000);
          if (failures.length >= 5) return reply(429);
          const [salt, hash] = env.ENDNOTE_HASH.split(":");
          if (!env.ENDNOTE_TOKEN || !salt || hash.length !== 128)
            return reply(503);
          if (
            typeof payload !== "string" ||
            payload.length > 128 ||
            !timingSafeEqual(
              scryptSync(payload, salt, 64),
              Buffer.from(hash, "hex"),
            )
          ) {
            failures.push(now);
            return reply(401);
          }
          failures = [];
          const session = randomBytes(32).toString("hex");
          sessions.set(session, now + 1800000);
          return reply(200, { session });
        }
        const session = req.headers.authorization?.slice(7) || "";
        if (!sessions.has(session)) return reply(401);
        if (action === "logout") {
          sessions.delete(session);
          return reply(200);
        }
        if (!["edit", "delete", "list"].includes(action)) return reply(400);
        const result = await fetch(
          env.VITE_SUPABASE_URL + "/rest/v1/rpc/endnote_local_admin",
          {
            method: "POST",
            headers: {
              apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ token: env.ENDNOTE_TOKEN, action, payload }),
            signal: AbortSignal.timeout(15000),
          },
        );
        if (!result.ok) return reply(result.status === 409 ? 409 : 502);
        reply(200, await result.json());
      } catch {
        reply(503);
      }
    });
  }
  return {
    name: "local-organizer",
    configureServer: attach,
    configurePreviewServer: attach,
  };
}
export default { plugins: [tailwind(), gateway()] };
