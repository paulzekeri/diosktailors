/**
 * Renders the app-icon set from the one emblem source: `assets/brand/mark.svg`.
 *
 * Chrome is the rasteriser, so the PNGs always match the SVG used by
 * `src/components/ui/BrandMark.tsx` and no image dependency enters the app.
 *
 *   npm run brand:icons
 *
 * Requires Google Chrome at the path below.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = path.resolve(__dirname, '..');
const PROFILE = path.join(ROOT, '.expo', 'brand-icon-profile');
const IVORY = '#F8F7F2';

const svg = fs.readFileSync(path.join(ROOT, 'assets', 'brand', 'mark.svg'), 'utf8');
/** Monochrome layer for Android: the same silhouette in one colour. */
const monoSvg = svg.replace(/#[0-9A-Fa-f]{6}/g, '#FFFFFF');

const JOBS = [
  { size: 1024, bg: IVORY, pad: 1, file: 'assets/images/icon.png' },
  { size: 64, bg: IVORY, pad: 1, file: 'assets/images/favicon.png' },
  { size: 512, bg: 'transparent', pad: 0.74, file: 'assets/images/splash-icon.png' },
  { size: 1024, bg: 'transparent', pad: 0.64, file: 'assets/images/android-icon-foreground.png' },
  { size: 1024, bg: 'transparent', pad: 0.64, file: 'assets/images/android-icon-monochrome.png', mono: true },
  { size: 192, bg: IVORY, pad: 0.82, file: 'public/icons/192.png' },
  { size: 512, bg: IVORY, pad: 0.82, file: 'public/icons/512.png' },
];

function page(art, bg, pad) {
  return `data:text/html;charset=utf-8,${encodeURIComponent(`<!doctype html>
<html><head><meta charset="utf-8" />
<style>
  html, body { margin: 0; height: 100%; background: ${bg === 'transparent' ? 'transparent' : bg}; }
  #wrap { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
  #art { width: ${pad * 100}%; height: ${pad * 100}%; }
  svg { display: block; width: 100%; height: 100%; }
</style></head>
<body><div id="wrap"><div id="art">${art}</div></div></body></html>`)}`;
}

function pngSize(file) {
  const buffer = fs.readFileSync(file);
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function render(url, size, target) {
  const result = spawnSync(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--default-background-color=00000000',
      `--user-data-dir=${PROFILE}`,
      `--window-size=${size},${size}`,
      `--screenshot=${target}`,
      url,
    ],
    { stdio: 'ignore' },
  );

  if (result.status !== 0 || !fs.existsSync(target)) {
    console.error(`failed: ${path.relative(ROOT, target)}`);
    process.exit(1);
  }
  const png = pngSize(target);
  console.log(
    `${path.relative(ROOT, target)} → ${png.width}×${png.height} (${Math.round(fs.statSync(target).size / 1024)} KB)`,
  );
}

for (const job of JOBS) {
  const target = path.join(ROOT, job.file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  render(page(job.mono ? monoSvg : svg, job.bg, job.pad), job.size, target);
}

// Solid ivory adaptive-icon background (a plain 1024 square, no art).
render(page('', IVORY, 1), 1024, path.join(ROOT, 'assets/images/android-icon-background.png'));
