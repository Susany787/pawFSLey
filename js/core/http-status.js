/** HTTP status code catalog, error resolver, API Response builder, and fallback prober. */

export const HTTP_STATUS_CATALOG = {
  200: {
    code: 200,
    statusText: "OK",
    category: "2xx",
    categoryLabel: "Success",
    titleEn: "Request Succeeded (200 OK)",
    titleTl: "Tagumpay ang Request (200 OK)",
    messageEn: "The server processed the request cleanly and returned the requested data.",
    messageTl: "Matagumpay na naproseso ng server ang request at naibalik ang tamang datos.",
    developerTip: "200 OK: standard success response for GET requests or completed fetches.",
  },
  201: {
    code: 201,
    statusText: "Created",
    category: "2xx",
    categoryLabel: "Success",
    titleEn: "Resource Created (201 Created)",
    titleTl: "Nagawa ang Resource (201 Created)",
    messageEn: "The server accepted your request and created a new explorer resource.",
    messageTl: "Tinanggap ng server ang request at nakagawa ng bagong resource.",
    developerTip: "201 Created: returned after POST requests that create a new record or profile.",
  },
  403: {
    code: 403,
    statusText: "Forbidden",
    category: "4xx",
    categoryLabel: "Client Error",
    titleEn: "Access Locked (403 Forbidden)",
    titleTl: "Nakasara ang Access (403 Forbidden)",
    messageEn: "Your request reached the server, but permission is required before opening this stop.",
    messageTl: "Nakarating ang request sa server, ngunit kailangan munang mabuksan ang naunang antas.",
    developerTip: "403 Forbidden: client understood request, server refuses access without required authorization/unlock.",
  },
  404: {
    code: 404,
    statusText: "Not Found",
    category: "4xx",
    categoryLabel: "Client Error",
    titleEn: "Oops — Even Parsley Couldn't Find That Page",
    titleTl: "Naku — Hindi Nahanap ang Pahinang Iyan",
    messageEn: "The requested URL or resource does not exist on the server. Check the path or head back home.",
    messageTl: "Walang ganitong pahina o link sa server. Suriin ang address o bumalik sa Home.",
    developerTip: "404 Not Found: target route or API resource does not exist at the requested path.",
  },
  500: {
    code: 500,
    statusText: "Internal Server Error",
    category: "5xx",
    categoryLabel: "Server Error",
    titleEn: "Something Broke on Our Server",
    titleTl: "May Problema sa Panig ng Server",
    messageEn: "The server encountered an unexpected problem while handling your request. Please try again.",
    messageTl: "Nagkaroon ng hindi inaasahang error sa server habang pinoproseso ang request.",
    developerTip: "500 Internal Server Error: unhandled server exception or failing upstream call; inspect server logs.",
  },
};

export const SUPPORTED_STATUS_CODES = [200, 201, 403, 404, 500];

export function getHttpStatusMeta(code) {
  const exact = HTTP_STATUS_CATALOG[code];
  if (exact) return exact;

  if (code >= 200 && code < 300) {
    return { ...HTTP_STATUS_CATALOG[200], code, statusText: "Success" };
  }
  if (code >= 400 && code < 500) {
    return {
      ...HTTP_STATUS_CATALOG[404],
      code,
      statusText: "Client Error",
      titleEn: `Client Request Error (${code})`,
      titleTl: `May Mali sa Request (${code})`,
    };
  }
  return {
    ...HTTP_STATUS_CATALOG[500],
    code: code >= 500 && code < 600 ? code : 500,
  };
}

export function resolveHttpError(error) {
  if (error != null && typeof error === "object") {
    const rawCode =
      typeof error.status === "number"
        ? error.status
        : typeof error.statusCode === "number"
          ? error.statusCode
          : 500;
    const msg =
      typeof error.message === "string" && error.message.trim()
        ? error.message
        : "Unexpected application error.";
    return { code: rawCode, detail: msg };
  }
  if (typeof error === "string" && error.trim()) {
    return { code: 500, detail: error };
  }
  return { code: 500, detail: "Unexpected application error." };
}

export function buildStatusPayload(rawCode, method = "GET", path = "/api/status") {
  const meta = getHttpStatusMeta(rawCode);
  return {
    ok: meta.code >= 200 && meta.code < 300,
    status: meta.code,
    statusText: meta.statusText,
    category: meta.category,
    categoryLabel: meta.categoryLabel,
    message: meta.messageEn,
    developerTip: meta.developerTip,
    method,
    path,
    timestamp: new Date().toISOString(),
  };
}

export function buildStatusApiResponse(rawCode, method = "GET", path = "/api/status") {
  const payload = buildStatusPayload(rawCode, method, path);
  return new Response(JSON.stringify(payload, null, 2), {
    status: payload.status,
    statusText: payload.statusText,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

/**
 * Probes /api/status?code=... when served by server.js. If hosted on a plain static
 * server (such as VS Code Live Server) without Node API routing, falls back cleanly
 * to a real browser Response object built from the same status payload builder.
 */
export async function probeStatusApi(rawCode) {
  const code = Number(rawCode) || 200;
  const method = code === 201 ? "POST" : "GET";
  const endpoint = `/api/status?code=${code}`;
  const started = performance.now();

  try {
    const res = await fetch(endpoint, { method });
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const payload = await res.json();
      const elapsedMs = Math.max(1, Math.round(performance.now() - started));
      return { payload, elapsedMs, ok: res.ok, source: "server" };
    }
  } catch {
    /* static/file server fallback below */
  }

  const simulated = buildStatusApiResponse(code, method, endpoint);
  const payload = await simulated.json();
  const elapsedMs = Math.max(1, Math.round(performance.now() - started));
  return { payload, elapsedMs, ok: simulated.ok, source: "static-fallback" };
}
