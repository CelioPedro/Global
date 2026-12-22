// Local static server for the prototype. Run from globalreuse-proto: bun tools/serve.ts [port]
// Unlike `python -m http.server` it answers Range requests (iPhone needs them to play video)
// and does not refuse connections when several pages load at once.
import { resolve, sep } from "path";

const root = resolve(".");
const port = Number(process.argv[2] || 5181);

Bun.serve({
  port,
  async fetch(req) {
    let path: string;
    try { path = decodeURIComponent(new URL(req.url).pathname); } catch { return new Response("Bad request", { status: 400 }); }
    if (path.endsWith("/")) path += "index.html";
    const full = resolve(root, "." + path);
    if (!full.startsWith(root + sep)) return new Response("Forbidden", { status: 403 });
    const file = Bun.file(full);
    if (!(await file.exists())) return new Response("Not found", { status: 404 });

    const headers: Record<string, string> = { "Content-Type": file.type, "Accept-Ranges": "bytes", "Cache-Control": "no-cache" };
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") || "");
    if (m && (m[1] || m[2])) {
      const size = file.size;
      const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
      const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      return new Response(await file.slice(start, end + 1).arrayBuffer(), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}` } });
    }
    return new Response(file, { headers });
  },
});
console.log(`http://localhost:${port}/`);
