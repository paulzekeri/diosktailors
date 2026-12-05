/**
 * Web journey test — the P9 regression, runnable on demand.
 *
 *   npm run build:web
 *   npm run e2e:web
 *
 * Serves `dist/` on a local port, drives headless Chrome over CDP (no extra
 * dependency), walks the full journey with text assertions and writes one
 * screenshot per step to `.tmp-shots/e2e/`. Exits non-zero on a failed
 * assertion, so it can gate a release when CI gains a display.
 */
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SHOTS = path.join(ROOT, '.tmp-shots', 'e2e');
const PORT = Number(process.env.E2E_PORT || 4399);
const DEBUG_PORT = Number(process.env.E2E_DEBUG_PORT || 9391);
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ORIGIN = `http://127.0.0.1:${PORT}`;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      let file = path.join(DIST, url);
      if (!file.startsWith(DIST)) {
        res.writeHead(403);
        res.end('forbidden');
        return;
      }
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      if (!fs.existsSync(file)) file = path.join(DIST, 'index.html');
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDevtools() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
      if (response.ok) return;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error('Chrome devtools endpoint never came up');
}

function connect(wsUrl) {
  const socket = new WebSocket(wsUrl);
  const pending = new Map();
  let nextId = 1;
  const ready = new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve);
    socket.addEventListener('error', (event) => reject(event.error || new Error('socket error')));
  });
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve: resolveCall, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else resolveCall(message.result);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  return { socket, ready, send };
}

/** Dispatch a click on the last element whose trimmed text matches exactly. */
const clickText = (text, index) => `(() => {
  const matches = [...document.querySelectorAll('div, a, button')]
    .filter((el) => el.textContent.trim() === ${JSON.stringify(text)}
      && el.children.length <= 3
      && el.getBoundingClientRect().height > 0);
  const el = matches[${typeof index === 'number' ? index : 'matches.length - 1'}];
  if (!el) return 'not found';
  const box = el.getBoundingClientRect();
  const base = { bubbles: true, cancelable: true, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2, button: 0 };
  el.dispatchEvent(new PointerEvent('pointerdown', { ...base, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
  el.dispatchEvent(new PointerEvent('pointerup', { ...base, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
  el.dispatchEvent(new MouseEvent('click', base));
  return 'clicked';
})()`;

/** Dispatch a click on an element by accessibility label. */
const clickLabel = (label) => `(() => {
  const el = document.querySelector('[aria-label=${JSON.stringify(label)}]');
  if (!el) return 'not found';
  const box = el.getBoundingClientRect();
  const base = { bubbles: true, cancelable: true, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2, button: 0 };
  el.dispatchEvent(new PointerEvent('pointerdown', { ...base, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
  el.dispatchEvent(new PointerEvent('pointerup', { ...base, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
  el.dispatchEvent(new MouseEvent('click', base));
  return 'clicked';
})()`;

const pageText = `document.body.innerText.replace(/\\s+/g, ' ').trim()`;

async function main() {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('No dist/index.html — run `npm run build:web` first.');
    process.exit(2);
  }

  fs.mkdirSync(SHOTS, { recursive: true });
  const server = await startServer();
  const chrome = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${path.join(ROOT, '.tmp-shots', 'e2e-profile')}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  let passed = 0;
  let failed = 0;

  try {
    await waitForDevtools();
    const target = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
    const { socket, ready, send } = connect(target.webSocketDebuggerUrl);
    await ready;
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 2, mobile: true });

    const run = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;
    const nav = async (route, wait = 6000) => {
      await send('Page.navigate', { url: `${ORIGIN}${route}` });
      await sleep(wait);
    };
    const shot = async (name, folder = '') => {
      const png = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
      const target = path.join(SHOTS, folder, `${name}.png`);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, Buffer.from(png.data, 'base64'));
    };

    // ── Device-size sweep (`npm run e2e:web -- --devices`) ──────────────────
    if (process.argv.includes('--devices')) {
      const ADAEZE = { userId: 'usr_adaeze', email: 'adaeze@dioks.app', fullName: 'Adaeze Okafor' };
      await nav('/');
      await send('Runtime.evaluate', {
        expression: `localStorage.setItem('dioks.mock.session.v1', ${JSON.stringify(JSON.stringify(ADAEZE))})`,
      });

      const DEVICES = [
        { name: 'iphone-se', width: 375, height: 667 },
        { name: 'iphone-13', width: 390, height: 844 },
        { name: 'pixel-6a', width: 412, height: 915 },
      ];

      const ROUTES = [
        ['about', '/about'],
        ['home', '/home'],
        ['due', '/due'],
        ['customer', '/customers/cus_1'],
        ['measure', '/customers/cus_1/measurements/new'],
        ['settings', '/settings'],
        ['paywall', '/paywall'],
      ];

      const overflow = `(() => {
        const doc = document.documentElement;
        const widest = [...document.querySelectorAll('*')].reduce((max, el) => {
          const rect = el.getBoundingClientRect();
          return rect.width > max ? rect.width : max;
        }, 0);
        return JSON.stringify({
          overflows: doc.scrollWidth > window.innerWidth + 1,
          widest: Math.round(widest),
          viewport: window.innerWidth,
        });
      })()`;

      let overflows = 0;
      for (const device of DEVICES) {
        await send('Emulation.setDeviceMetricsOverride', {
          width: device.width,
          height: device.height,
          deviceScaleFactor: 2,
          mobile: true,
        });

        for (const [name, route] of ROUTES) {
          await nav(route, 5000);
          const result = JSON.parse(await run(overflow));
          if (result.overflows) overflows += 1;
          await shot(`${device.name}-${name}`, 'devices');
          console.log(
            `DEVICE ${device.name.padEnd(10)} ${name.padEnd(9)} ${result.overflows ? 'OVERFLOW' : 'ok'} · widest ${result.widest}px / ${result.viewport}px`,
          );
        }
      }

      socket.close();
      console.log(`\nDevice sweep complete · ${overflows} overflow${overflows === 1 ? '' : 's'} · .tmp-shots/e2e/devices`);
      chrome.kill();
      server.close();
      process.exit(overflows === 0 ? 0 : 1);
    }
    if (process.argv.includes('--screens')) {
      const setSession = (session) =>
        send('Runtime.evaluate', {
          expression: `localStorage.setItem('dioks.mock.session.v1', ${JSON.stringify(JSON.stringify(session))})`,
        });

      const ADAEZE = { userId: 'usr_adaeze', email: 'adaeze@dioks.app', fullName: 'Adaeze Okafor' };
      const FRESH = { userId: 'usr_new', email: 'new@dioks.app', fullName: 'New Tailor' };
      const EXPIRED = { userId: 'usr_expired', email: 'expired@dioks.app', fullName: 'Bola Adeyemi' };

      const capture = async (name, route, wait = 5000) => {
        await nav(route, wait);
        await shot(name, 'screens');
        console.log(`SCREEN ${name}`);
      };

      await nav('/');
      await run('localStorage.clear()');
      await capture('01-login-first', '/');
      await capture('01b-about', '/about');

      for (const [name, route] of [
        ['02-login', '/login'],
        ['03-register', '/register'],
        ['04-forgot', '/forgot-password'],
        ['05-reset', '/reset-password'],
      ]) {
        await capture(name, route, 4200);
      }

      await setSession(FRESH);
      for (const [name, route] of [
        ['06-onboarding-welcome', '/welcome'],
        ['07-onboarding-business', '/business'],
        ['08-onboarding-units', '/units'],
        ['09-onboarding-referral', '/referral'],
        ['10-onboarding-done', '/done'],
      ]) {
        await capture(name, route, 4200);
      }

      await setSession(ADAEZE);
      for (const [name, route] of [
        ['11-home', '/home'],
        ['12-customers', '/customers'],
        ['13-new-customer', '/customers/new'],
        ['14-customer-profile', '/customers/cus_1'],
        ['15-customer-edit', '/customers/cus_1/edit'],
        ['16-measurement-entry', '/customers/cus_1/measurements/new?category=cat_women_gown'],
        ['17-measurement-chooser', '/customers/cus_1/measurements/new'],
        ['18-new-project', '/customers/cus_1/projects/new'],
        ['19-projects', '/projects'],
        ['20-project-detail', '/projects/prj_1'],
        ['21-project-edit', '/projects/prj_1/edit'],
        ['22-attachments', '/projects/prj_1/attachments'],
        ['23-archived', '/archived'],
        ['24-categories', '/settings/categories'],
        ['25-category-editor', '/settings/categories/cat_women_gown'],
        ['26-due', '/due'],
        ['27-settings', '/settings'],
        ['27a-more', '/more'],
        ['27b-notifications', '/notifications'],
        ['27c-support', '/support'],
        ['28-settings-business', '/settings/business'],
        ['29-settings-preferences', '/settings/preferences'],
        ['30-settings-whatsapp', '/settings/whatsapp-templates'],
        ['31-settings-subscription', '/settings/subscription'],
        ['32-settings-referral', '/settings/referral'],
        ['33-settings-export', '/settings/export'],
        ['34-settings-danger', '/settings/danger'],
        ['35-trash', '/trash'],
        ['36-paywall', '/paywall'],
      ]) {
        await capture(name, route);
      }

      await setSession(EXPIRED);
      await capture('37-expired-settings', '/settings');
      await capture('38-expired-blocked', '/customers/new');

      socket.close();
      console.log('\nScreen sweep complete · .tmp-shots/e2e/screens');
      chrome.kill();
      server.close();
      process.exit(0);
    }
    const step = async (name, needle) => {
      const text = await run(pageText);
      const ok = text.includes(needle);
      await shot(name);
      if (ok) {
        passed += 1;
        console.log(`PASS  ${name}`);
      } else {
        failed += 1;
        console.log(`FAIL  ${name} — missing “${needle}”`);
        console.log(`      saw: ${text.slice(0, 220)}…`);
      }
      return ok;
    };

    // ── Login first; the landing page lives at /about ───────────────────────
    await nav('/');
    await run("localStorage.clear()");
    await nav('/');
    await step('01-login-first', 'Welcome back');

    await nav('/about');
    await step('01b-about', 'Your measurement');

    await nav('/login');
    await run(clickText('Use', 0));
    await sleep(800);
    await run(clickText('Sign in'));
    await sleep(7000);
    await step('02-home', 'Hello, Adaeze');

    // ── The book ────────────────────────────────────────────────────────────
    await nav('/customers');
    await step('03-customers', 'Adaeze Okafor');

    await run(clickText('Adaeze Okafor'));
    await sleep(5500);
    await step('04-customer-profile', 'Measurements');

    // ── Due and WhatsApp ────────────────────────────────────────────────────
    await nav('/due');
    await step('05-due', 'Overdue');

    await run(clickText('WhatsApp'));
    await sleep(1800);
    await step('06-whatsapp-preview', 'Send on WhatsApp');
    await run(clickLabel('Close'));
    await sleep(600);

    // ── Settings, subscription, templates, trash, danger ────────────────────
    await nav('/settings');
    await step('07-settings', 'Subscription & billing');

    await run(clickText('Subscription & billing'));
    await sleep(5500);
    await step('08-subscription', 'MVP Regular');

    await nav('/settings/categories');
    await step('09-categories', 'Garments');

    await nav('/trash');
    await step('10-trash', 'Recently deleted');

    await nav('/settings/danger');
    await step('11-danger-zone', 'Danger zone');

    await nav('/paywall');
    await step('12-paywall-active', 'Your plan');

    // ── Expired account is read-only, everywhere ────────────────────────────
    await run(
      `localStorage.setItem('dioks.mock.session.v1', JSON.stringify({ userId: 'usr_expired', email: 'expired@dioks.app', fullName: 'Bola Adeyemi' }))`,
    );
    await nav('/settings');
    await step('13-expired-settings', 'Expired · read-only');

    await nav('/customers/new', 5500);
    await step('14-expired-blocked', 'Your subscription has ended');

    // ── Optional accessibility audit (`npm run e2e:web -- --a11y`) ──────────
    if (process.argv.includes('--a11y')) {
      const routes = ['/', '/customers', '/due', '/settings', '/settings/preferences', '/paywall'];
      const audit = `(() => {
        const buttons = [...document.querySelectorAll('[role="button"], [role="switch"], [role="tab"]')];
        const small = buttons.filter((el) => {
          const rect = el.getBoundingClientRect();
          return rect.height > 0 && rect.height < 44;
        });
        // An empty alt is correct for a decorative image; only a missing one is a defect.
        const images = [...document.querySelectorAll('img')].filter(
          (img) => !img.hasAttribute('alt') && !img.closest('[aria-label], [aria-hidden="true"]'),
        ).length;
        const fields = [...document.querySelectorAll('input, textarea')].filter(
          (el) => !el.getAttribute('aria-label') && !el.getAttribute('placeholder'),
        ).length;
        return JSON.stringify({
          controls: buttons.length,
          under44: small.length,
          sample: small.slice(0, 3).map((el) => (el.textContent || '').trim().slice(0, 20)),
          imagesWithoutAlt: images,
          unlabelledFields: fields,
        });
      })()`;

      for (const route of routes) {
        await nav(route, 5000);
        console.log(`A11Y  ${route}  ${await run(audit)}`);
      }

      await send('Emulation.setPageScaleFactor', { pageScaleFactor: 1.3 });
      await nav('/about', 5000);
      await shot('a11y-landing-130');
      await nav('/settings', 5000);
      await shot('a11y-settings-130');
      await send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
    }

    socket.close();
  } catch (error) {
    failed += 1;
    console.error('Journey aborted:', error instanceof Error ? error.message : error);
  } finally {
    chrome.kill();
    server.close();
  }

  console.log(`\n${passed} passed · ${failed} failed · screenshots in .tmp-shots/e2e`);
  process.exit(failed === 0 ? 0 : 1);
}

main();
