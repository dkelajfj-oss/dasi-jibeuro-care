import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('./out/', import.meta.url);
const dir = new URL('care/', root);
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const write = (p, v) => writeFileSync(new URL(p, dir), v);
mkdirSync(new URL('admin/', dir), { recursive: true });
mkdirSync(new URL('privacy/', dir), { recursive: true });
const old = read('./demo/index.html');
function section(start, end) {
  const i = old.indexOf(start),
    j = old.indexOf(end, i + start.length);
  if (i === -1 || j === -1) throw new Error('Missing UI section ' + start);
  return old.slice(i, j);
}
const brand = section('<div class="brand-group">', '<button type="button" class="region-chip"');
const art = section('<div class="hero-art"', '</section>');
const quick = section('<nav class="quick-grid', '</nav>') + '</nav>';
const nav = section('<nav class="tabbar"', '</nav>') + '</nav>';
const icons = read('./demo/app.js').match(
  /var FALLBACK_GLYPHS = [\s\S]*?function initFallbackGlyphs\(\) \{[\s\S]*?\n  \}/,
)?.[0];
if (!icons) throw new Error('Missing icons');
write('glyphs.js', icons + '\ninitFallbackGlyphs();');
const page = read('./care/index.html')
  .replace('<!--brand-->', brand)
  .replace('<!--art-->', art)
  .replace(
    '<!--quick-->',
    quick.replace('가족 안심 리포트', '돌봄 진행 현황').replace('하루 돌봄 일지', '예약 상태 확인'),
  )
  .replace('<!--nav-->', nav.replace('안심 리포트', '진행 현황'));
write('index.html', page);
for (const file of [
  'care.css',
  'common.js',
  'guardian.js',
  'admin/index.html',
  'admin/console.js',
  'privacy/index.html',
  'privacy.js',
]) {
  copyFileSync(new URL('care/' + file, import.meta.url), new URL(file, dir));
}
const oldHeaders = read('./demo/_headers').split(/\r?\n/);
const policy = oldHeaders.find((line) => line.includes('Content-Security-Policy:'));
const headers =
  oldHeaders.filter((line) => line !== policy).join('\n') +
  '\n' +
  ['/', '/index.html', '/404', '/404.html'].map((p) => p + '\n' + policy).join('\n') +
  '\n/care/*\n' +
  policy.replace("connect-src 'none'", "connect-src 'self'") +
  '\n  Cache-Control: no-store\n  X-Frame-Options: DENY\n';
write('../_headers', headers);
write('../_routes.json', JSON.stringify({ version: 1, include: ['/care/api/*'], exclude: [] }));
