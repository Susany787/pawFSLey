/** HTTP error metadata and error resolver used by app error screens. */

export const HTTP_STATUS_CATALOG = {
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

export function getHttpStatusMeta(code) {
  const exact = HTTP_STATUS_CATALOG[code];
  if (exact) return exact;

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

