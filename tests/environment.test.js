import assert from "node:assert/strict";
import test from "node:test";
import { selectEnvironment } from "../js/core/environment.js";
import { routeHrefFor } from "../js/core/router.js";

test("local and cloud-test environments preserve their existing mode and storage behavior", () => {
  const local = selectEnvironment({ search: "" });
  assert.equal(local.name, "local");
  assert.equal(local.cloudEnabled, false);
  assert.equal(local.useLocalAccountStorage, true);
  assert.equal(local.allowInternalDemo, true);

  const cloudTest = selectEnvironment({ search: "?cloud-test=1" });
  assert.equal(cloudTest.name, "cloud-test");
  assert.equal(cloudTest.cloudEnabled, true);
  assert.equal(cloudTest.useLocalAccountStorage, false);
  assert.equal(cloudTest.preserveCloudTestQuery, true);
});

test("production ignores client mode selectors and uses cloud-only routes and storage", () => {
  const production = selectEnvironment({
    productionBuild: true,
    search: "?cloud-test=1&cloud-demo=1&mode=local",
  });
  assert.equal(production.name, "production");
  assert.equal(production.cloudEnabled, true);
  assert.equal(production.useLocalAccountStorage, false);
  assert.equal(production.preserveCloudTestQuery, false);
  assert.equal(production.allowInternalDemo, false);
  assert.equal(routeHrefFor("/home", production), "#/home");
});

test("route generation preserves the cloud-test selector only in cloud-test mode", () => {
  assert.equal(routeHrefFor("/home", selectEnvironment({ search: "?cloud-test=1" })), "?cloud-test=1#/home");
  assert.equal(routeHrefFor("/home", selectEnvironment({ search: "" })), "#/home");
});
