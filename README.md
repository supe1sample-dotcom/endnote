# ENDNOTE 2026

Local invitation and performance registration for the KPS Nehru Nagar farewell at Roman Park. The site uses React, TypeScript, Vite, Tailwind theme tokens, CSS motion, native dialogs, local fonts, Lucide, and Supabase. No deployment or GitHub repository is required.

## Run on Windows

Use Node 26 and npm 11. The installed workspace is ready to run.

```powershell
Set-Location D:\endnote
npm ci
npm run dev
```

Open http://127.0.0.1:5176/ or http://127.0.0.1:5176/admin. Use npm run build for dist, then npm run preview for a local production preview. A future host must serve index.html for /admin and handle HTTPS. Indexing is disabled until publication. Set an absolute og:image URL and canonical URL when a public origin exists.

## Configuration

The local .env.local contains VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. To reconstruct it, copy .env.example and fill in the project's publishable key. Restart Vite and rebuild after changes. VITE values ship to browsers. Never supply a secret or service key. The submission endpoint is the project's REST RPC submit_endnote.

## Data and access

Project vrhhdwujuxrtygtapxjf hosts the pre-existing public.endnote table. The migration endnote.sql is already applied. Do not rerun it. LEGACY shares the project only. The new application never queries or writes the registrations table or calls LEGACY functions.

The nine writable fields are participantName, classSection, activity, actDescription, participation, teamName, teamMembers, contact and notes. PostgreSQL assigns id, created_at, registration_number and registration_id. Identity gaps are expected after failed, rolled-back or deleted entries. Never infer IDs from totals or reset numbering on delete.

Anonymous callers submit only via submit_endnote(entry jsonb). A fixed search path, explicit field list, validation constraint and scoped permissions limit the privileged operation. Only the new ID returns. Equivalent participant, phone, section, activity, participation, description and team entries conflict even when notes differ. Five successful entries per number in five minutes trigger a temporary limit. This does not stop distributed abuse or prove number ownership. Consider gateway throttling before broad publication. A lost response may require an organizer to look up the ID. No public lookup exists.

## Local password access

The /admin page uses one password. Run npm run dev or npm run preview on this computer. The Vite server checks the salted scrypt hash in ENDNOTE_HASH, blocks sign-in after five failures in five minutes and issues an in-memory 30-minute session. Logout revokes it. Reloading the page requires a new login. Keep the shared password private and choose a stronger one before any wider use. No email, authenticator or Supabase account is required for this local workflow.

The server sends a separate random credential from ENDNOTE_TOKEN to the restricted endnote_local_admin function (admin.sql, already applied). The function compares a SHA-256 digest before permitting list, edit or delete on public.endnote only. Back up .env.local securely. Never expose these two server values with VITE prefixes. If the token is lost, create a new random 32-byte token, update the matching digest in the SQL function via a reviewed replacement migration and restart the server. The existing RLS admin claim policy remains unchanged. No new user or table was created.

The organizer endpoint accepts same-origin loopback requests only. A static dist host cannot run this local gateway. Printouts can contain student details. CSV and Excel exports are excluded.

## Content and files

- src/model.ts holds event facts, IST formatting, countdown, field options and validation. Change matching constraints in a reviewed follow-up migration when changing registration choices. Dance, Singing, Other act, Solo and Group follow the reference workflow. The local assumption is class 11 or 12 with an alphanumeric section and an Indian mobile number. Other acts require a description.
- src/main.tsx holds invitation copy, dress labels, FAQ, links, gallery and motion. Review index.html metadata and copy after event changes. No event end time is supplied. The venue link searches by name.
- src/Form.tsx and src/Dialog.tsx handle registration, confirmation and editing. src/Admin.tsx contains organizer controls. src/db.ts creates the Supabase client. src/style.css contains responsive design and motion.
- public/branding/logo.png and art/venue.png came from the organizer. Original AI artwork lives under art. Optimized images are in public/images. Replace dress-class11-boys, dress-class11-girls, dress-class12-boys or dress-class12-girls WebP files and corresponding -sm variants together. art/process.mjs regenerates the illustration set from the four source compositions. Keep backups before regenerating. The site uses CSS for texture and framing and the supplied botanical seal.
- For genuine photos with permission, strip location metadata, place compressed files under public/images/gallery and add objects with file and caption strings to src/gallery.ts. Leave the array empty until photographs are approved. Rebuild after edits.

## Verification

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH="D:\endnote\browsers"
npx playwright install chromium firefox webkit
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
npm run test:gallery
node art/check.mjs
```

Tests use Node assertions and Playwright. The browser suite runs the production preview on port 5186. Registration and authenticated administration use mocked REST and Auth responses. The separate gallery test uses local fixtures. art/check.mjs samples headless Chromium on port 5187 and writes screenshots. Measurements are machine-specific. No real-device or field INP claims are implied.

The live SQL verification in tests/rollback.sql ran in one transaction with a simulated admin claim. It checked anonymous submission, duplicate rejection, non-admin isolation, admin update and delete and anonymous privileges. The test rolled back and left zero rows. It consumed sequence numbers, including ENDNOTE-001. Do not run it routinely on the live database. An invalid HTTPS request also confirmed the configured endpoint rejected a missing contact. A live local password sign-in loaded the dashboard. Invalid passwords and reuse of a signed-out session returned HTTP 401.

## Local results

Node 26.15.0 on Windows, Playwright headless Chromium, 1440 × 900, production build on loopback, no network emulation. One isolated run measured load 237 ms, LCP 864 ms, CLS 0.0105, 727493 resource transfer bytes, 389 ms of long tasks and 31 requestAnimationFrame callbacks per second averaged over the initial 5.5 seconds. The 60 FPS target was not established. Initial JavaScript was 76.74 kB gzip. Desktop and portrait hero files were 250294 and 252494 bytes. Mobile disables the large opening zoom. Reduced motion skips the intro.

Five unit tests, 15 browser cases across Chromium, Firefox and WebKit, and the separate Chromium gallery fixture passed. Viewports ranged from 320 × 640 to 2560 × 1080. Screenshots are in art. The build logs nonfatal Lucide module directive warnings.



The repository copy of admin.sql is a template. Replace REPLACE_WITH_SERVER_TOKEN_SHA256 with the SHA-256 digest of the private server token before applying to a fresh database. The existing database is already configured.

## Hosted dashboard

Vercel serves /admin from index.html and forwards /api/organizer to the endnote-organizer Supabase Edge Function. Local Vite continues to use its separate loopback gateway. Only browser-safe Supabase settings are in .env.production. The production password is stored in the owner's ignored .env.hosted-admin file. Never put it in Git or a VITE variable. Enter just the value following the equals sign.

The Edge Function validates the access code and issues a signed 30-minute session kept in page memory. Signing out drops the browser token. A copied token remains valid until expiry or rotation. Failed-login limits are per running instance. The function uses its own authentication with verify_jwt disabled and restricts operations to ENDNOTE records. The server key is supplied by the Edge runtime. To rotate the code, generate 24 new random bytes encoded as base64url, store privately, generate a random 16-byte salt encoded as hex and use its UTF-8 text as PASSWORD_SALT. Derive 32 bytes with PBKDF2-HMAC-SHA256 at 600000 iterations and substitute the hex result for PASSWORD_DIGEST in a private deployment copy, then redeploy endnote-organizer. This also invalidates earlier sessions. The repository template fails closed until configured.
