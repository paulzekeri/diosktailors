# Putting DIOKS online for the client to test

The Phase 9 build is a **static web app** (Expo Router SPA export — `npm run build:web` → `dist/`).
There is no server, no database and no API yet (Supabase lands in P10), so any static host will do.
`dist/` is 46 hashed JS chunks plus icons and a manifest — a Vercel deploy takes well under a minute.

Two routes are supported:

| | Vercel | cPanel (your dev hosting) |
|---|---|---|
| Speed | import repo → deploy (~1 min) | build, zip, upload, extract |
| HTTPS | free, automatic | cPanel AutoSSL (free, a few minutes) |
| Updates | `git push` → auto deploy | re-upload `dist/` |
| Share link | `dioks-fashionsuite.vercel.app` | `dev.yourdomain.com` |
| SPA fallback | `vercel.json` (already committed) | `public/.htaccess` (already committed) |

**Recommended: Vercel** for the client pass — nothing to zip, and every push gives a fresh preview URL.
Use cPanel when the client should see it on your own domain (`dev.yourdomain.com`).

---

## TL;DR — the 5-minute Vercel-only path

For shipping a review link today, without touching DNS:

```powershell
cd C:\diosktailors\app
git status -sb              # expect: ## master...origin/master  (nothing to push)
npx vercel login            # browser confirm, once — sign in with GitHub
npx vercel --prod           # Y · Enter · N · dioks-fashionsuite · ./ · N
```

1. Create a free account at <https://vercel.com/signup> → **Continue with GitHub** as `paulzekeri`.
   Hobby plan, no card.
2. The deploy prints `https://dioks-fashionsuite-….vercel.app`. Open it **on your phone**.
3. If the URL asks for a Vercel login: *Settings → Deployment Protection → Vercel Authentication →
   Disabled*.
4. Send the client the link plus the message in section 3 of this file.

`vercel.json` already sets `installCommand`, `buildCommand` and `outputDirectory`, so nothing has to be
configured in the dashboard. Adding a custom domain later is section 1c.

---

## 0. Before either route

```powershell
cd C:\diosktailors\app
npm run typecheck          # tsc --noEmit
npm test                   # 251 vitest tests
npm run build:web          # production export into dist/
```

Expected tail: `Exported: dist`. Check `dist\index.html` and `dist\manifest.webmanifest` exist.

> `app/` is currently **9 commits ahead of `origin/master`**. Vercel's Git integration builds from
> GitHub, so push first — otherwise the client sees an older build:
>
> ```powershell
> cd C:\diosktailors\app
> git status -sb
> git push origin master
> ```

**Which build to ship?** A plain `npm run build:web` hides the "View the design system" CTA and
redirects `/dev/gallery` to the landing — correct for a client. Add `EXPO_PUBLIC_SHOW_DEV=1` only if
you want them to walk the component gallery too.

---

## 1. Vercel

### 1a. Fastest — from the CLI (no dashboard clicking)

```powershell
cd C:\diosktailors\app
npx vercel login          # once, browser opens
npx vercel --prod         # first run asks the questions below
```

Answers for the first run:

| Prompt | Answer |
|---|---|
| Set up and deploy? | `y` |
| Which scope? | your personal account / the DIOKS team |
| Link to existing project? | `n` |
| Project name? | `dioks-fashionsuite` |
| In which directory is your code located? | `./` (the repo root **is** `app/`) |
| Want to modify these settings? | `n` — or `y` if it guesses wrong (see 1b) |

It prints the production URL (`https://dioks-fashionsuite.vercel.app`). Send that to the client.

### 1b. Dashboard route (auto-deploy every push)

1. **vercel.com → Add New… → Project → Import Git Repository** → `paulzekeri/diosktailors`.
   (The remote is the SSH alias `git@github-eshglobal:paulzekeri/diosktailors.git`; if the repo is not
   in the list, connect GitHub in *Account Settings → Git* first.)
2. **Configure Project** — these values are **already committed in `vercel.json`**
   (`installCommand`, `buildCommand`, `outputDirectory`), so the dashboard should show them prefilled.
   Confirm they match:

   | Field | Value |
   |---|---|
   | Framework Preset | **Other** |
   | Root Directory | `./` |
   | Build Command | `npm run build:web` |
   | Output Directory | `dist` |
   | Install Command | `npm ci` (lockfile v3 is complete — verified) |
   | Node.js Version | 22.x (SDK 58 needs ≥20) |

3. **Environment Variables** (optional — none are required today):

   | Name | Value | Why |
   |---|---|---|
   | `EXPO_PUBLIC_DATA_SOURCE` | `mock` | explicit, matches `.env.example` |
   | `EXPO_PUBLIC_SHOW_DEV` | *(leave unset)* | set to `1` only for a demo/design-review build |

4. **Deploy**. The build log should end with `Exported: dist`.
5. **Settings → Domains** → add `dev.dioks.com` or whatever the client expects (CNAME at your DNS host).

### 1c. Putting it on `dioks.lit-grp.com`

`lit-grp.com` DNS is hosted at `ns25/ns26.doveserver.com` (cPanel, `147.124.220.162`), so the record is
yours to add — `dioks.com` belongs to someone else and is not involved.

1. Vercel → *Project → Settings → Domains → Add* → `dioks.lit-grp.com`.
2. Vercel replies with the value to point at — a **CNAME to `cname.vercel-dns.com`**.
3. cPanel (doveserver) → **Zone Editor** → `lit-grp.com` → **+ Add CNAME Record**:
   Name `dioks`, Record `cname.vercel-dns.com.`, TTL 300 → Save.
   *(No record for `dioks` exists today — verified with a DNS lookup — so nothing can break.)*
4. Wait for propagation (usually 1–10 min), then Vercel issues the TLS certificate automatically.
   The address becomes `https://dioks.lit-grp.com` with a padlock, still served by Vercel.

Keep the `*.vercel.app` URL too — it keeps working, which is handy as a backup link for the client.

> **Hosting plan note:** Vercel's free **Hobby** plan is for non-commercial work. A client project that
> is being sold needs **Pro** (~$20/month). Fine for a test link during review; decide before launch.
> The cPanel route (section 2) has no such restriction but is a manual upload each time.

### 1d. When the CLI says "Logged out" after the browser step

`npx vercel login` opens a browser **device-authorisation page**: you must click **Confirm / Continue**
and leave that tab open until it says *Device Authorized*, and the terminal must print
`Congratulations! You are now logged in`. If the tab is closed early, nothing is written and the next
command fails with:

```
> Logged out.
> Run `vercel deploy --temporary` ... or `vercel login` to log in.
```

Check with `npx vercel whoami`. Two ways forward:

- **Skip the CLI** — the dashboard is the same deploy with no device flow (section 1b).
- **Token instead of a browser** — <https://vercel.com/account/settings/tokens> → *Create Token* →
  copy it, then:
  ```powershell
  cd C:\diosktailors\app
  $env:VERCEL_TOKEN = "paste-the-token-here"
  npx vercel link --yes --project dioks-fashionsuite
  npx vercel --prod --yes
  ```
  (`--yes` accepts the defaults already committed in `vercel.json`; the token keeps it fully headless.)

### 1e. Two Vercel gotchas

- **Deployment Protection** — if the client sees a Vercel login page instead of the app, go to
  *Project → Settings → Deployment Protection* and set **Vercel Authentication: Disabled** (or keep it
  on and send a *Protection Bypass for Automation* link).
- **Stale build after a push** — `dist/` is git-ignored, which is correct: Vercel builds it. Never commit it.

---

## 2. cPanel (dev hosting)

### 2a. Use a subdomain, not a subfolder

`dist/index.html` loads its bundles from the **server root** (`/_expo/static/js/...`, `/icons/...`), so
uploading to `public_html/dioks/` gives a blank page. Do one of these:

- **Preferred:** *cPanel → Domains → Create A New Domain* → `dev.yourdomain.com` with document root
  `public_html/dev`. The app then sits at the root of that host name and the absolute paths resolve.
- **If it must live in a subfolder:** add the base path to `app.json`, rebuild, and set `RewriteBase`
  in `.htaccess` to match:

  ```json
  "experiments": { "typedRoutes": true, "reactCompiler": true, "baseUrl": "/dioks" }
  ```

### 2b. Upload

```powershell
cd C:\diosktailors\app
npm run build:web
cd C:\diosktailors
powershell -NoProfile -ExecutionPolicy Bypass -File .\make-zip.ps1
# -> 87 entries | 1743 KB | index.html=True .htaccess=True manifest=True backslash-entries=0
```

`make-zip.ps1` packs `app\dist` into `dioks-web.zip` with forward-slash entry names and includes the
dotfiles. **Do not use `Compress-Archive` here:** Windows PowerShell 5.1 writes `\` as the path separator,
and cPanel then extracts files literally named `assets\images\...` instead of folders — the app loads a
blank page. The script also prints the checks above, so you can confirm `.htaccess` and `index.html` are
inside before uploading.

1. *cPanel → File Manager* → open the subdomain document root (`public_html/dev`).
2. Delete the placeholder `index.html` cPanel puts there.
3. **Upload** `dioks-web.zip` → right-click → **Extract** → delete the zip.
4. *Settings → Show Hidden Files (dotfiles)* → confirm **`.htaccess`** is present (it ships inside
   `dist/`). Without it, deep links 404 on reload.
5. *cPanel → SSL/TLS Status → Run AutoSSL* → wait for the padlock. HTTPS is required before the client
   can add the app to their home screen.
6. Open `https://dev.yourdomain.com` — the landing screen should appear.

> **Optional — one-command uploads instead of zipping.** You already have an SSH alias for this box
> (`Host esh-uat` → `147.124.220.162`, user `litgrpco`), but it currently wants a password. Paste the
> public key (`C:\Users\PCS\.ssh\id_ed25519.pub`) into *cPanel → SSH Access → Manage SSH Keys → Import
> Key → Authorize*, then future deploys are just:
>
> ```powershell
> scp -r .\dist\* esh-uat:~/public_html/dev/
> ```

### 2c. Test the exact upload before you upload it

The E2E harness already serves `dist/` with the same SPA fallback cPanel uses:

```powershell
cd C:\diosktailors\app
npm run build:web
npm run e2e:web            # 14-step journey against dist/ (needs Chrome)
```

That proves the exported files are self-sufficient — the only extra on cPanel is Apache honouring `.htaccess`.

---

### 2d. Automating it: GitHub Actions → cPanel

`.github/workflows/deploy-cpanel.yml` builds `dist/` on every push to `master` and publishes it to
`/home/litgrpco/public_html/dioks.lit-grp.com` over SSH. It is **inert until you switch it on**, so
committing it cannot break anything.

*Settings → Secrets and variables → Actions:*

| Kind | Name | Value |
|---|---|---|
| Variable | `DEPLOY_ENABLED` | `true` ← this is the on/off switch |
| Secret | `CPANEL_SSH_KEY` | the full private key (`~/.ssh/id_ed25519`) |
| Secret | `CPANEL_HOST` | `147.124.220.162` |
| Secret | `CPANEL_USER` | `litgrpco` |
| Secret | `CPANEL_PATH` | `/home/litgrpco/public_html/dioks.lit-grp.com` |
| Secret | `SITE_URL` | `https://dioks.lit-grp.com` |

What the job does: `npm ci` → `npm test` → `npm run build:web` → refuses to publish unless
`dist/index.html`, `dist/.htaccess` and `dist/manifest.webmanifest` all exist → uploads a tarball →
on the server it **refuses to delete anything** unless the working directory path contains
`dioks.lit-grp.com` → extracts → smoke-tests `/`, `/customers`, `/manifest.webmanifest`, `/icons/192.png`.

> Anyone who can push a workflow can read a repository secret. Prefer a **dedicated deploy key**
> (`ssh-keygen -t ed25519 -f ~/.ssh/dioks_ci -N "" -C "dioks-ci"`), authorize only its `.pub` in
> cPanel, and store that private key in `CPANEL_SSH_KEY` — not your personal key.

---

## 3. What to tell the client

Send this with the link:

> **DIOKS FashionSuite — preview build.** Open it on a phone (it is designed for phones only).
> **iPhone:** Safari → Share → *Add to Home Screen*. **Android:** Chrome → ⋮ → *Install app*.
>
> Log in with any of these — password **`demo1234`**:
>
> | Email | What it shows |
> |---|---|
> | `adaeze@dioks.app` | Active studio, 9-day trial, full demo data |
> | `expired@dioks.app` | Expired plan — everything read-only; **Renew** on the paywall restores editing |
> | `new@dioks.app` | No profile yet — runs onboarding from the start |
>
> **Please read:** this build has **no server yet** — it uses on-device demo data, so anything you type
> lives only in that browser and is not backed up. Please **do not enter real customer details or a real
> password**, and expect two devices to show two separate sets of data. Syncing, real accounts and email
> verification arrive with the database phase (P10).

### Resetting the demo for a clean walkthrough

The data lives in the browser's local storage:

- **iPhone:** Settings → Safari → *Clear History and Website Data*, or delete the home-screen icon.
- **Android:** Chrome → ⋮ → Settings → Site settings → Storage → find the site → *Clear & reset*.
- **Desktop:** DevTools → Application → Storage → *Clear site data*.

Or use the in-app **Design system → Reset demo data** if you shipped the `EXPO_PUBLIC_SHOW_DEV=1` build.

---

## 4. Checklist

- [ ] `npm run typecheck` clean
- [ ] `npm test` 251 passing
- [ ] `npm run build:web` → `Exported: dist`
- [ ] `git push origin master` (repo was 9 ahead)
- [ ] Deployed, and the landing screen renders on a **phone**, not just the desktop browser
- [ ] Deep link reload works: open `https://<host>/customers`, refresh → still loads
- [ ] Log in as all three demo accounts; `expired@dioks.app` shows the read-only banner
- [ ] `https://<host>/manifest.webmanifest` returns JSON; `favicon.ico` and `/icons/192.png` return 200
- [ ] Deployment Protection disabled (Vercel) so the client is not asked to log in
- [ ] Link + demo credentials + the "no server yet" note sent to the client
