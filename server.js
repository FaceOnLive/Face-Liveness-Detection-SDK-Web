// Face liveness detection web demo: a static page plus a tiny proxy that keeps the hub API key on the server.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" };
const MAX = 8 * 1024 * 1024;

export function createServer({ hubUrl = process.env.FACEONLIVE_URL || "http://127.0.0.1:8090", apiKey = process.env.FACEONLIVE_API_KEY, fetchImpl = fetch } = {}) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    const send = (code, body, type = "application/json") => { res.writeHead(code, { "content-type": type, "x-content-type-options": "nosniff" }); res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
    try {
      if (req.method === "POST" && url.pathname === "/api/liveness") {
        const ct = req.headers["content-type"] || "";
        if (!ct.startsWith("multipart/form-data")) return send(400, { error: "send multipart/form-data with an 'image' field" });
        const chunks = []; let size = 0;
        for await (const c of req) { size += c.length; if (size > MAX) return send(413, { error: "image is larger than 8 MB" }); chunks.push(c); }
        const headers = { "content-type": ct };
        if (apiKey) headers.authorization = `Bearer ${apiKey}`;
        const r = await fetchImpl(`${hubUrl}/api/v1/face/liveness`, { method: "POST", headers, body: Buffer.concat(chunks), signal: AbortSignal.timeout(60000) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) return send(r.status >= 500 ? 502 : r.status, { error: j.error?.code || "hub_error", message: j.error?.message || "The hub could not process the image." });
        return send(200, { decision: j.decision, score: j.score });  // only what the page needs
      }
      if (req.method === "GET" && url.pathname === "/healthz") return send(200, { status: "ok" });
      if (req.method === "GET") {
        const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
        if (!/^[\w.-]+$/.test(name) || !TYPES[path.extname(name)]) return send(404, { error: "not found" });
        return send(200, await readFile(path.join(ROOT, name)), TYPES[path.extname(name)]);
      }
      send(405, { error: "method not allowed" });
    } catch (e) {
      send(e.name === "TimeoutError" ? 504 : e.code === "ENOENT" ? 404 : 502, { error: e.code === "ENOENT" ? "not found" : "hub_unreachable", message: e.code === "ENOENT" ? "not found" : "Could not reach the hub." });
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}`));
}
