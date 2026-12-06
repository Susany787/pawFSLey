import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getHttpStatusMeta,
  resolveHttpError,
} from "../js/core/error-status.js";

describe("HTTP error helpers", () => {
  it("returns catalog metadata and category fallbacks accurately", () => {
    assert.equal(getHttpStatusMeta(403).statusText, "Forbidden");
    assert.equal(getHttpStatusMeta(404).category, "4xx");
    assert.equal(getHttpStatusMeta(500).category, "5xx");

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
});
