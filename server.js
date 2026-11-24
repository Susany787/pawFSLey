import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderErrorPage } from "./js/core/error-page.js";
import { buildStatusApiResponse } from "./js/core/http-status.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8080);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".ico": "image/x-icon",
};

export function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

      // Real HTTP status endpoint (200, 201, 403, 404, 500)
      if (url.pathname === "/api/status") {
        const rawParam = url.searchParams.get("code");
        const fallback = req.method === "POST" ? 201 : 200;
        const requested = rawParam ? Number(rawParam) : fallback;
        const code = Number.isFinite(requested) ? requested : 400;

        const apiRes = buildStatusApiResponse(code, req.method || "GET", `${url.pathname}${url.search}`);
        const body = await apiRes.text();
        res.writeHead(apiRes.status, apiRes.statusText, {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
        });
        res.end(body);
        return;
      }

      const rel = url.pathname === "/" ? "index.html" : url.pathname.replace(/^\/+/, "");
      const candidate = path.resolve(__dirname, rel);
      if (!candidate.startsWith(__dirname)) {
        res.writeHead(403, "Forbidden", { "content-type": "text/plain; charset=utf-8" });
        res.end("403 Forbidden");
        return;
      }

      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const stat = fs.statSync(candidate);
        const ext = path.extname(candidate).toLowerCase();
        const type = MIME[ext] || "application/octet-stream";
        const headers = { "content-type": type, "accept-ranges": "bytes" };
        if (ext === ".html" || ext === ".css" || ext === ".js") {
          headers["cache-control"] = "no-store";
        }
        const rangeHeader = req.headers.range;
        if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
          const [rawStart, rawEnd] = rangeHeader.replace(/^bytes=/, "").split("-");
          const start = rawStart ? Number(rawStart) : 0;
          const end = rawEnd ? Math.min(Number(rawEnd), stat.size - 1) : stat.size - 1;
          if (start <= end && start < stat.size) {
            headers["content-range"] = `bytes ${start}-${end}/${stat.size}`;
            headers["content-length"] = String(end - start + 1);
            res.writeHead(206, "Partial Content", headers);
            fs.createReadStream(candidate, { start, end }).pipe(res);
            return;
          }
        }
        headers["content-length"] = String(stat.size);
        res.writeHead(200, "OK", headers);
        fs.createReadStream(candidate).pipe(res);
        return;
      }

      // Static SPA fallback for non-asset browser paths
      const isAsset = url.pathname.includes(".");
      if (isAsset) {
        res.writeHead(404, "Not Found", { "content-type": "text/plain; charset=utf-8" });
        res.end("404 Not Found");
        return;
      }

      const indexHtml = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
      const knownPaths = new Set([
        "/",
        "/setup",
        "/home",
        "/map",
        "/practice",
        "/library",
        "/badges",
        "/settings",
        "/help",
      ]);
      const isDynamicKnown =
        /^\/(level|library|practice)\/[^/]+$/.test(url.pathname) || knownPaths.has(url.pathname);
      res.writeHead(isDynamicKnown ? 200 : 404, { "content-type": "text/html; charset=utf-8" });
      res.end(indexHtml);
    } catch (err) {
      console.error(err);
      res.writeHead(500, "Internal Server Error", { "content-type": "text/html; charset=utf-8" });
      res.end(renderErrorPage(500, "Internal Server Error"));
    }
  });
}

export function listenWithFallback(startPort = PORT, maxAttempts = 10) {
  const server = createServer();
  let currentPort = startPort;
  let attempts = 0;

  return new Promise((resolve, reject) => {
    const onError = (err) => {
      if (err && err.code === "EADDRINUSE" && attempts < maxAttempts) {
        attempts += 1;
        const busyPort = currentPort;
        currentPort += 1;
        console.log(`Port ${busyPort} is already in use, trying http://localhost:${currentPort}...`);
        server.listen(currentPort);
      } else {
        server.off("error", onError);
        reject(err);
      }
    };

    server.on("error", onError);
    server.listen(currentPort, () => {
      server.off("error", onError);
      console.log(`PawFSLey running at http://localhost:${currentPort}`);
      resolve({ server, port: currentPort });
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  listenWithFallback(PORT).catch((err) => {
    console.error("Failed to start PawFSLey server:", err);
    process.exit(1);
  });
}
