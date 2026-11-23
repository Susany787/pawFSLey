export function renderErrorPage(code = 500, statusText = "Internal Server Error") {
  const safeCode = Number.isFinite(code) ? code : 500;
  const safeText = String(statusText || "Internal Server Error");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>HTTP ${safeCode} · ${safeText} — PawFSLey</title>
    <style>
      *{box-sizing:border-box;margin:0;padding:0}
      body{font-family:system-ui,-apple-system,sans-serif;background:#e8eef6;color:#261d4f;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px}
      .card{max-width:480px;width:100%;background:#ffffff;border:3px solid #d7cdf6;border-radius:24px;padding:32px;text-align:center;box-shadow:0 12px 30px -12px rgba(38,29,79,0.25)}
      .badge{display:inline-block;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;background:#fde2e7;color:#8c2640;border:1px solid #f4a4b8;margin-bottom:14px}
      h1{font-size:26px;font-weight:800;margin-bottom:8px}
      p{font-size:14px;color:#5b5380;line-height:1.6;margin-bottom:20px}
      .debug{background:#f7f4fb;border:1px solid #e3dcf5;border-radius:14px;padding:12px 14px;text-align:left;font-family:ui-monospace,monospace;font-size:12px;color:#4a4170;margin-bottom:22px}
      a{display:inline-block;padding:11px 22px;background:#5948d6;color:#ffffff;text-decoration:none;border-radius:14px;font-size:14px;font-weight:700}
      a:hover{filter:brightness(1.08)}
    </style>
  </head>
  <body>
    <main class="card" role="alert">
      <span class="badge">HTTP ${safeCode} · 5xx Server Error</span>
      <h1>Something broke on our server</h1>
      <p>The server encountered an unexpected error (${safeCode} ${safeText}) while handling your request. Please refresh or return to PawFSLey.</p>
      <div class="debug">
        <strong>Developer Debug:</strong><br />
        Status: ${safeCode} ${safeText}<br />
        Category: 5xx Server Error
      </div>
      <a href="/">Go back home</a>
    </main>
  </body>
</html>`;
}
