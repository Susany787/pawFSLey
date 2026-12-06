import { environment } from "./environment.js";

const routeListeners = new Set();

function safeDecode(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function currentRoute() {
  if (typeof window === "undefined") return "/";
  const hash = window.location.hash;
  if (hash && hash.startsWith("#")) {
    const cleaned = hash.slice(1).split("?")[0];
    return cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
  }
  let path = window.location.pathname || "/";
  if (window.location.hostname.endsWith(".github.io")) {
    path = path.replace(/^\/[^/]+/, "") || "/";
  }
  if (path === "/index.html" || path.endsWith("/index.html")) return "/";
  return path;
}

export function navigate(to) {
  if (typeof window === "undefined") return;
  const target = to.startsWith("/") ? to : `/${to}`;
  if (window.location.hash !== `#${target}`) {
    window.location.hash = `#${target}`;
  } else {
    emitRoute();
  }
  window.scrollTo({ top: 0, behavior: "instant" });
}

export function hrefFor(to) {
  return routeHrefFor(to, environment);
}

export function routeHrefFor(to, selectedEnvironment) {
  const target = to.startsWith("/") ? to : `/${to}`;
  return selectedEnvironment.preserveCloudTestQuery ? `?cloud-test=1#${target}` : `#${target}`;
}

export function subscribeRoute(fn) {
  routeListeners.add(fn);
  return () => routeListeners.delete(fn);
}

function emitRoute() {
  const route = currentRoute();
  routeListeners.forEach((fn) => fn(route));
}

if (typeof window !== "undefined") {
  let lastRoute = currentRoute();
  const onLocationChange = () => {
    const route = currentRoute();
    if (route === lastRoute) return;
    lastRoute = route;
    emitRoute();
  };
  window.addEventListener("hashchange", onLocationChange);
  window.addEventListener("popstate", onLocationChange);
  if (typeof document !== "undefined" && (environment.preserveCloudTestQuery || document.querySelector("base[href]"))) {
    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const selector = environment.preserveCloudTestQuery ? 'a[href^="?cloud-test=1#/"]' : 'a[href^="#/"]';
      const link = event.target?.closest?.(selector);
      if (!link || link.target || link.hasAttribute("download")) return;
      event.preventDefault();
      navigate(link.getAttribute("href").split("#")[1]);
    });
  }
}

export function matchRoute(path) {
  if (path === "/" || path === "") return { name: "welcome", params: {} };
  if (path === "/setup") return { name: "setup", params: {} };
  if (path === "/home") return { name: "home", params: {} };
  if (path === "/map") return { name: "map", params: {} };
  if (path === "/practice") return { name: "practiceIndex", params: {} };
  if (path === "/library") return { name: "libraryIndex", params: {} };
  if (path === "/badges") return { name: "badges", params: {} };
  if (path === "/settings") return { name: "settings", params: {} };
  if (path === "/help") return { name: "help", params: {} };

  const levelMatch = /^\/level\/([^/]+)$/.exec(path);
  if (levelMatch) return { name: "level", params: { levelId: safeDecode(levelMatch[1]) } };

  const practiceMatch = /^\/practice\/([^/]+)$/.exec(path);
  if (practiceMatch) return { name: "practiceMode", params: { mode: safeDecode(practiceMatch[1]) } };

  const libraryMatch = /^\/library\/([^/]+)$/.exec(path);
  if (libraryMatch) return { name: "libraryBook", params: { levelId: safeDecode(libraryMatch[1]) } };

  return { name: "notFound", params: { path } };
}
