import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderErrorPage } from "./js/core/error-page.js";
import { buildStatusApiResponse } from "./js/core/http-status.js";
import { SECURITY_HEADERS, createRateLimiter, isBlockedPath } from "./js/core/security.js";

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
  ".txt": "text/plain; charset=utf-8",
};

const KNOWN_SPA_PATHS = new Set([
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

function withSecurityHeaders(extra = {}) {
  return { ...SECURITY_HEADERS, ...extra };
}

function sendPlain(res, status, statusText, body, extraHeaders = {}, isHead = false) {
  res.writeHead(
    status,
    statusText,
    withSecurityHeaders({ "content-type": "text/plain; charset=utf-8", ...extraHeaders }),
  );
  res.end(isHead ? undefined : body);
}

export function createServer(options = {}) {
  const checkApiLimit = createRateLimiter({
    windowMs: options.rateLimitWindowMs ?? 60_000,
    maxRequests: options.rateLimitMax ?? 60,
  });

  return http.createServer(async (req, res) => {
    const method = (req.method || "GET").toUpperCase();
    const isHead = method === "HEAD";

    try {
      const rawUrl = req.url || "/";
      const url = new URL(rawUrl, `http://${req.headers.host || "localhost"}`);

      // Reject raw traversal attempts before URL normalization hides them
      const rawPathOnly = rawUrl.split(/[?#]/)[0];
      let decodedRawPath;
      try {
        decodedRawPath = decodeURIComponent(rawPathOnly);
      } catch {
        sendPlain(res, 400, "Bad Request", "400 Bad Request", {}, isHead);
        return;
      }

      if (decodedRawPath.includes("..") || decodedRawPath.includes("\0") || decodedRawPath.includes("\\")) {
        sendPlain(res, 403, "Forbidden", "403 Forbidden", {}, isHead);
        return;
      }

      // Real HTTP status endpoint (200, 201, 403, 404, 500) with method & rate-limit guards
      if (url.pathname === "/api/status") {
        if (!["GET", "HEAD", "POST"].includes(method)) {
          sendPlain(
            res,
            405,
            "Method Not Allowed",
            "405 Method Not Allowed",
            { allow: "GET, HEAD, POST" },
            isHead,
          );
          return;
        }

        const clientIp = req.socket?.remoteAddress || "local";
        const limit = checkApiLimit(clientIp);
        if (!limit.allowed) {
          res.writeHead(
            429,
            "Too Many Requests",
            withSecurityHeaders({
              "content-type": "application/json; charset=utf-8",
              "cache-control": "no-store",
              "retry-after": String(limit.retryAfterSec),
            }),
          );
          res.end(
            isHead
              ? undefined
              : JSON.stringify({
                  status: 429,
                  statusText: "Too Many Requests",
                  message: "Rate limit exceeded for /api/status. Please retry shortly.",
                }),
          );
          return;
        }

        const rawParam = url.searchParams.get("code");
        const fallback = method === "POST" ? 201 : 200;
        const requested = rawParam ? Number(rawParam) : fallback;
        const code = Number.isFinite(requested) ? requested : 400;

        const apiRes = buildStatusApiResponse(code, method, `${url.pathname}${url.search}`);
        const body = await apiRes.text();
        res.writeHead(
          apiRes.status,
          apiRes.statusText,
          withSecurityHeaders({
            "content-type": "application/json; charset=utf-8",
            "cache-control": "no-store",
            "x-ratelimit-remaining": String(limit.remaining),
          }),
        );
        res.end(isHead ? undefined : body);
        return;
      }

      // Static & SPA routes only permit GET and HEAD
      if (method !== "GET" && method !== "HEAD") {
        sendPlain(
          res,
          405,
          "Method Not Allowed",
          "405 Method Not Allowed",
          { allow: "GET, HEAD" },
          isHead,
        );
        return;
      }

      let decodedPathname;
      try {
        decodedPathname = decodeURIComponent(url.pathname);
      } catch {
        sendPlain(res, 400, "Bad Request", "400 Bad Request", {}, isHead);
        return;
      }

      // Block dotfiles (.git, .env, .wrangler) and server/test source files
      if (isBlockedPath(decodedPathname)) {
        sendPlain(res, 403, "Forbidden", "403 Forbidden", {}, isHead);
        return;
      }

      const rel = decodedPathname === "/" ? "index.html" : decodedPathname.replace(/^\/+/, "");
      const candidate = path.resolve(__dirname, rel);
      const rootPrefix = __dirname.endsWith(path.sep) ? __dirname : `${__dirname}${path.sep}`;
      if (candidate !== __dirname && !candidate.startsWith(rootPrefix)) {
        sendPlain(res, 403, "Forbidden", "403 Forbidden", {}, isHead);
        return;
      }

      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const stat = fs.statSync(candidate);
        const ext = path.extname(candidate).toLowerCase();
        const type = MIME[ext] || "application/octet-stream";
        const headers = withSecurityHeaders({
          "content-type": type,
          "accept-ranges": "bytes",
          "cache-control":
            ext === ".html" || ext === ".css" || ext === ".js"
              ? "no-store"
              : "public, max-age=86400",
        });

        const rangeHeader = req.headers.range;
        if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
          const [rawStart, rawEnd] = rangeHeader.replace(/^bytes=/, "").split("-");
          const start = rawStart ? Number(rawStart) : 0;
          const end = rawEnd ? Math.min(Number(rawEnd), stat.size - 1) : stat.size - 1;
          if (start <= end && start < stat.size) {
            headers["content-range"] = `bytes ${start}-${end}/${stat.size}`;
            headers["content-length"] = String(end - start + 1);
            res.writeHead(206, "Partial Content", headers);
            if (isHead) {
              res.end();
              return;
            }
            fs.createReadStream(candidate, { start, end }).pipe(res);
            return;
          }
        }

        headers["content-length"] = String(stat.size);
        res.writeHead(200, "OK", headers);
        if (isHead) {
          res.end();
          return;
        }
        fs.createReadStream(candidate).pipe(res);
        return;
      }

      // Missing static assets return strict 404
      if (decodedPathname.includes(".")) {
        sendPlain(res, 404, "Not Found", "404 Not Found", {}, isHead);
        return;
      }

      // Static SPA fallback for browser routes
      const indexHtml = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
      const isDynamicKnown =
        /^\/(level|library|practice)\/[^/]+$/.test(decodedPathname) ||
        KNOWN_SPA_PATHS.has(decodedPathname);
      res.writeHead(
        isDynamicKnown ? 200 : 404,
        withSecurityHeaders({
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        }),
      );
      res.end(isHead ? undefined : indexHtml);
    } catch (err) {
      console.error(err);
      res.writeHead(
        500,
        "Internal Server Error",
        withSecurityHeaders({
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        }),
      );
      res.end(isHead ? undefined : renderErrorPage(500, "Internal Server Error"));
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
