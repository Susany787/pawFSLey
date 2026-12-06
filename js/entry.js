import { environment } from "./core/environment.js";

const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
if (environment.allowInternalDemo && loopback && new URLSearchParams(location.search).get("cloud-demo") === "1") {
  await import("./pages/cloudDemo.js");
} else {
  await import("./main.js");
}
