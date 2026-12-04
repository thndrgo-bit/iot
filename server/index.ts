import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Store } from "./store";

// DESERT GUARD reference server: serves the built app (dist/) and the sync API (/api).
// Run: npm start (build + serve) — http://localhost:8787
const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const DIST = path.resolve(here, "../dist");
const store = new Store(process.env.DATA_DIR || path.join(here, "data"));
const MAX_BODY = 8 * 1024 * 1024;

const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon" };

function send(res: http.ServerResponse, code: number, body: unknown) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

function readBody(req: http.IncomingMessage): Promise<any> {
  return new Promise((ok, ko) => {
    let size = 0; const chunks: Buffer[] = [];
    req.on("data", c => { size += c.length; if (size > MAX_BODY) { ko(new Error("too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => { try { ok(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); } catch (e) { ko(e); } });
    req.on("error", ko);
  });
}

async function api(req: http.IncomingMessage, res: http.ServerResponse, url: URL) {
  const p = url.pathname.replace(/^\/api/, "");
  if (req.method === "GET" && p === "/health") return send(res, 200, { ok: true, serverTime: Date.now(), version: 1 });
  if (req.method === "POST" && p === "/sync") {
    let body; try { body = await readBody(req); } catch { return send(res, 400, { error: "Corps JSON invalide ou trop volumineux." }); }
    if (!Array.isArray(body.ops) || body.ops.length > 500) return send(res, 400, { error: "ops: tableau de 1 à 500 opérations attendu." });
    return send(res, 200, { results: store.applyOps(body.ops), serverTime: Date.now() });
  }
  if (req.method === "GET" && p === "/resources") {
    const since = Number(url.searchParams.get("since") || 0);
    const bb = url.searchParams.get("bbox")?.split(",").map(Number);
    const bbox = bb && bb.length === 4 && bb.every(Number.isFinite) ? bb : null;
    const serverTime = Date.now();
    return send(res, 200, { ...store.resources(Number.isFinite(since) ? since : 0, bbox), serverTime });
  }
  let m = p.match(/^\/resources\/([\w-]+)$/);
  if (req.method === "GET" && m) {
    const r = store.data.resources[m[1]];
    if (!r) return send(res, 404, { error: "Ressource introuvable." });
    return send(res, 200, { resource: r, verifications: Object.values(store.data.verifications).filter(v => v.resourceId === r.id), reports: Object.values(store.data.reports).filter(x => x.resourceId === r.id) });
  }
  if (req.method === "GET" && p === "/expeditions") {
    const userId = url.searchParams.get("userId");
    return send(res, 200, { expeditions: Object.values(store.data.expeditions).filter(e => !userId || e.userId === userId) });
  }
  m = p.match(/^\/expeditions\/([\w-]+)\/points$/);
  if (req.method === "GET" && m) {
    const id = m[1];
    return send(res, 200, { points: Object.values(store.data.routePoints).filter(x => x.expeditionId === id).sort((a, b) => a.seq - b.seq) });
  }
  send(res, 404, { error: "Route API inconnue." });
}

function serveStatic(res: http.ServerResponse, url: URL) {
  let file = path.join(DIST, decodeURIComponent(url.pathname));
  if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DIST, "index.html"); // SPA fallback
  if (!fs.existsSync(file)) { res.writeHead(503, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("dist/ absent : lancez « npm run build » ou « npm start »."); }
  const ext = path.extname(file);
  const noCache = file.endsWith("index.html") || /sw\.js$|workbox-|registerSW/.test(file);
  res.writeHead(200, { "Content-Type": TYPES[ext] || "application/octet-stream", "Cache-Control": noCache ? "no-cache" : "public, max-age=31536000, immutable" });
  fs.createReadStream(file).pipe(res);
}

http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  if (url.pathname.startsWith("/api/")) api(req, res, url).catch(e => send(res, 500, { error: String(e?.message || e) }));
  else serveStatic(res, url);
}).listen(PORT, () => console.log(`DESERT GUARD 2040 — http://localhost:${PORT}  (API: /api, données: ${process.env.DATA_DIR || "server/data"})`));
