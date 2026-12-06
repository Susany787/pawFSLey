# Phase 2A presentation

> Historical Phase 2A runbook. Phase 2B added cloud Paw Pass recovery and card support; use [`PHASE2B-RECOVERY.md`](./PHASE2B-RECOVERY.md) for the current local demo flow. The hosted-test section below is not part of the current local verification.

## Local demonstration

Use Node 24 or newer. In PowerShell at the repository root, set the process secret once, then start the loopback-only server.

```powershell
if (-not $env:PAW_DEMO_PEPPER) {
    $env:PAW_DEMO_PEPPER = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
}
node .\scripts\phase2a-demo.mjs
```

Open **http://localhost:8789/?cloud-test=1** for the integrated PawFSLey screens. The loopback-only `?cloud-demo=1` page is an internal API harness. Use the same browser profile and hostname throughout. The default URL opens the existing game. The demo stores a non-exportable device key in its own IndexedDB database and sends a password-equivalent proof over same-origin Fetch. Local SQLite data lives under the ignored `.wrangler/paw-demo/` directory. Keep the same PowerShell environment to restart the server with the same pepper. A lost pepper or cleared browser key makes prior demo credentials unusable. Use disposable nicknames. Recovery and cross-device login are outside this demo.

1. Select **Get Started** and enroll a disposable account on the existing Paw Pass form. The server checks the username at submission.
2. Complete normal setup: choose an avatar, read the prologue, choose a nickname and jump to Level 1.
3. Advance the first story panel using Next or ArrowRight. Refresh to resume panel two. Other gameplay changes in cloud-test mode last for the current in-memory session.
4. Open Settings and log out. Visiting `/api/v1/me` now returns 401. Use the normal login screen in cloud-test mode, then reopen Level 1.
5. Visit `http://localhost:8789/` for the existing local game. It uses its own accounts and saves.

Run `npm.cmd test` for the automated suites. Node tests execute the actual migration and SQL against SQLite through a local adapter. Cloudflare D1 runtime behavior requires a separately approved hosted check.

## Separate hosted test, after approval

Use the installed Wrangler in PowerShell from the repository root. The following first-time setup uses the test Worker `pawfsley-phase2a-test` and database `pawfsley-phase2a-test-db`. Confirm the account shown by `whoami` and reserve these names for this test. Use the template provided here rather than the Phase 1 configuration.

```powershell
$wrangler = '.\node_modules\.bin\wrangler.cmd'
$testConfig = '.\wrangler.phase2a.local.jsonc'
$dbName = 'pawfsley-phase2a-test-db'
& $wrangler whoami
if ($LASTEXITCODE -ne 0) { throw 'Wrangler account check failed' }
if (Test-Path -LiteralPath $testConfig) { throw 'A test configuration already exists. Review it before reusing it.' }
Copy-Item -LiteralPath '.\wrangler.phase2a.jsonc' -Destination $testConfig
& $wrangler d1 create $dbName --config $testConfig --no-update-config
if ($LASTEXITCODE -ne 0) { throw 'Test database creation failed' }

$dbId = [guid]::Parse((Read-Host 'Paste the database_id printed for pawfsley-phase2a-test-db')).ToString()
$config = Get-Content -Raw -LiteralPath $testConfig | ConvertFrom-Json
if ($config.name -ne 'pawfsley-phase2a-test') { throw 'Unexpected Worker name' }
$config | Add-Member -NotePropertyName d1_databases -NotePropertyValue @(
    @{ binding = 'DB'; database_name = $dbName; database_id = $dbId; migrations_dir = 'migrations' }
)
[IO.File]::WriteAllText((Resolve-Path -LiteralPath $testConfig).Path, ($config | ConvertTo-Json -Depth 8))
& $wrangler d1 migrations apply $dbName --remote --config $testConfig
if ($LASTEXITCODE -ne 0) { throw 'Test migration failed' }

npm.cmd run build:cloudflare
if ($LASTEXITCODE -ne 0) { throw 'Asset build failed' }
& $wrangler deploy --config $testConfig --name pawfsley-phase2a-test
if ($LASTEXITCODE -ne 0) { throw 'Test deployment failed' }
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))" | & $wrangler secret put AUTH_PEPPER --config $testConfig --name pawfsley-phase2a-test
if ($LASTEXITCODE -ne 0) { throw 'Setting the test Worker secret failed' }
```

Generate the test pepper once. Replacing it invalidates existing demo proofs. The API returns 503 until the binding and secret are available. Append `/?cloud-test=1` to the test URL printed by Wrangler. Verify enrollment, refresh/resume, logout rejection, and new sign-in on HTTPS. Repeat the nine Phase 1 hosted checks on this separate test Worker, including real video ranges. Use lifecycle testing rather than printing authentication bodies or cookies. Free-plan API traffic shares Worker and database quotas.

## Rollback

Stop the local demo with Ctrl+C. The Phase 1 deployment and local browser accounts are independent of this test. To reverse the code locally, review the working tree first and preserve subsequent edits. Undo only these Phase 2A edits in the shared files:

- Restore the module source in `index.html` from `./js/entry.js` to `./js/main.js`.
- Remove the `handleApi` import and `/api/` dispatch from `worker/media.js`.
- Remove the two Phase 2A config names and the `migrations` directory entry from the local blocklist in `js/core/security.js`.
- Remove the `wrangler.phase2a.local.jsonc` ignore line after moving any generated test config outside the repository.

Archive the new Phase 2A files listed in the implementation report, then rebuild the public package and run the original tests. Preserve the existing Phase 1 Worker, packaging script, Wrangler configuration and lockfile. Keep the ignored demo SQLite directory if its disposable records are still needed. If a hosted test is later approved, disable access to the separate test Worker first; retiring its D1 data is a separate destructive decision.
