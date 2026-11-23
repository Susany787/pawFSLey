import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  SUPPORTED_STATUS_CODES,
  buildStatusApiResponse,
  getHttpStatusMeta,
  resolveHttpError,
} from "../js/core/http-status.js";

describe("HTTP status helpers", () => {
  it("supports the core 2xx, 4xx, and 5xx codes", () => {
    assert.deepEqual([...SUPPORTED_STATUS_CODES], [200, 201, 403, 404, 500]);
  });

  it("returns catalog metadata and category fallbacks accurately", () => {
    assert.equal(getHttpStatusMeta(200).statusText, "OK");
    assert.equal(getHttpStatusMeta(201).category, "2xx");
    assert.equal(getHttpStatusMeta(403).statusText, "Forbidden");
    assert.equal(getHttpStatusMeta(404).category, "4xx");
    assert.equal(getHttpStatusMeta(500).category, "5xx");

    assert.equal(getHttpStatusMeta(204).category, "2xx");
    assert.equal(getHttpStatusMeta(418).category, "4xx");
    assert.equal(getHttpStatusMeta(503).category, "5xx");
  });

  it("extracts HTTP status codes from error objects or defaults to 500", () => {
    assert.deepEqual(resolveHttpError({ status: 403, message: "Level locked" }), {
      code: 403,
      detail: "Level locked",
    });
    assert.deepEqual(resolveHttpError({ statusCode: 404, message: "Missing sign" }), {
      code: 404,
      detail: "Missing sign",
    });
    assert.deepEqual(resolveHttpError("Database unreachable"), {
      code: 500,
      detail: "Database unreachable",
    });
    assert.deepEqual(resolveHttpError(null), {
      code: 500,
      detail: "Unexpected application error.",
    });
  });

  it("builds real Response objects with matching HTTP status codes and JSON bodies", async () => {
    for (const code of SUPPORTED_STATUS_CODES) {
      const method = code === 201 ? "POST" : "GET";
      const response = buildStatusApiResponse(code, method, `/api/status?code=${code}`);
      assert.equal(response.status, code);
      assert.equal(response.ok, code >= 200 && code < 300);

      const body = await response.json();
      assert.equal(body.status, code);
      assert.equal(body.method, method);
      assert.equal(body.path, `/api/status?code=${code}`);
    }
  });
});
