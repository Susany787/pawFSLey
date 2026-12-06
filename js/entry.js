const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
if (loopback && new URLSearchParams(location.search).get("cloud-demo") === "1") {
  await import("./pages/cloudDemo.js");
} else {
  await import("./main.js");
}
