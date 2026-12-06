import { handleApi } from "./api.js";
import { SECURITY_HEADERS } from "../js/core/security.js";

const mediaPath = /^\/assets\/(videos|clues)\//;
const rangePattern = /^bytes=(\d*)-(\d*)$/i;

function responseHeaders(source) {
  const headers = new Headers(source);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  return headers;
}

function matchesIfRange(value, headers) {
  if (!value) return true;
  if (value.startsWith('"')) return value === headers.get("ETag");
  const modified = headers.get("Last-Modified");
  const timestamp = Date.parse(value);
  return modified !== null && Number.isFinite(timestamp) && timestamp === Date.parse(modified);
}

function streamSlice(body, start, length) {
  const reader = body.getReader();
  let skip = start;
  let remaining = length;

  return new ReadableStream({
    async pull(controller) {
      while (remaining > 0) {
        const { done, value } = await reader.read();
        if (done) throw new Error("Video ended before the requested range");
        if (skip >= value.byteLength) {
          skip -= value.byteLength;
          continue;
        }

        const chunk = value.subarray(skip, skip + remaining);
        skip = 0;
        remaining -= chunk.byteLength;
        controller.enqueue(chunk);
        if (remaining === 0) {
          controller.close();
          void reader.cancel().catch(() => {});
        }
        return;
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/api/")) return handleApi(request, env);
    if (!mediaPath.test(pathname)) return env.ASSETS.fetch(request);

    const isHead = request.method === "HEAD";
    if (!isHead && request.method !== "GET") {
      return new Response(null, {
        status: 405,
        headers: responseHeaders({ Allow: "GET, HEAD" }),
      });
    }

    const headers = new Headers(request.headers);
    const range = headers.get("Range")?.match(rangePattern);
    const ifRange = headers.get("If-Range");
    headers.delete("Range");
    headers.delete("If-Range");
    const hasSingleRange = !isHead && range && (range[1] || range[2]);
    if (hasSingleRange) {
      headers.set("Accept-Encoding", "identity");
    }

    const asset = await env.ASSETS.fetch(new Request(request, { headers }));
    if (asset.status === 200 && asset.headers.get("Content-Type")?.startsWith("text/html")) {
      await asset.body?.cancel();
      return new Response(null, { status: 404, headers: responseHeaders() });
    }

    if (asset.status !== 200) return asset;

    const resultHeaders = responseHeaders(asset.headers);
    resultHeaders.set("Accept-Ranges", "bytes");

    if (!hasSingleRange || !asset.body || !matchesIfRange(ifRange, asset.headers)) {
      return new Response(asset.body, { headers: resultHeaders });
    }

    const rawSize = asset.headers.get("Content-Length");
    const encoded = asset.headers.has("Content-Encoding") && asset.headers.get("Content-Encoding") !== "identity";
    const buffered = rawSize === null || encoded ? await asset.arrayBuffer() : null;
    const size = buffered?.byteLength ?? Number(rawSize);
    if (encoded) {
      resultHeaders.delete("Content-Encoding");
      resultHeaders.delete("ETag");
    }

    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;

    if (start >= size || start > end) {
      if (!buffered) await asset.body.cancel();
      resultHeaders.set("Content-Range", `bytes */${size}`);
      resultHeaders.delete("Content-Length");
      return new Response(null, { status: 416, headers: resultHeaders });
    }

    const length = end - start + 1;
    resultHeaders.set("Content-Range", `bytes ${start}-${end}/${size}`);
    resultHeaders.set("Content-Length", String(length));
    let body;
    if (buffered) {
      body = new Uint8Array(buffered, start, length);
    } else {
      const sliced = streamSlice(asset.body, start, length);
      const fixed = new FixedLengthStream(length);
      void sliced.pipeTo(fixed.writable).catch(() => {});
      body = fixed.readable;
    }
    return new Response(body, { status: 206, headers: resultHeaders });
  },
};
