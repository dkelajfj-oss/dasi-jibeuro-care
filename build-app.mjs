import { appendFileSync, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const mobile = new URL('./mobile/', import.meta.url);
const out = new URL('./out/app/', import.meta.url);
const from = (path) => readFileSync(new URL(path, mobile), 'utf8');
const put = (path, content) => writeFileSync(new URL(path, out), content);
mkdirSync(out, { recursive: true });

// Share the demo's actual screens, images and state, without importing the live /care/ app.
const html = from('../demo/index.html')
  .replace('lang="ko" data-wide', 'lang="ko"')
  .replace('<title>다홈</title>', from('metadata.html'))
  .replace('<link rel="icon" href="data:,">', '')
  .replace('href="fonts.css"', 'href="/fonts.css"')
  .replace('<div class="home-grid">', from('toolbar.html') + '\n<div class="home-grid">')
  .replace('실제 이용 가족 후기', '이용 가족 후기 예시')
  .replace('보호자 휴대폰으로 돌봄 현황을 카카오톡 알림톡으로 보내드려요.', '시연용입니다. 실제 전화번호를 입력하지 마세요.')
  .replace('실제 서비스에서는 카카오 비즈니스 채널 알림톡으로 자동으로 보내드려요.', '시연용 알림입니다. 실제 카카오톡은 발송되지 않아요.')
  .replace('</body>', '<script src="mobile.js"></script>\n</body>');
if (!html.includes('id="appShare"') || !html.includes('rel="manifest"')) throw Error('Missing app controls');
put('index.html', html);

// Keep the APK's single column layout even on desktop, including dialogs and admin views.
const css = from('../demo/style.css').replace(/@media \(min-width: (\d+)px\)/g,
  (rule, width) => Number(width) > 480 ? '@media not all' : rule);
put('style.css', css + '\n' + from('mobile.css'));
const originals = ['app.js', 'care-hospital.png', 'care-meal.png', 'care-meds.png'];
const extras = ['mobile.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'maskable-512.png'];
for (const file of originals) copyFileSync(new URL('../demo/' + file, mobile), new URL(file, out));
put('app.js', from('../demo/app.js')
  .replace('>실제 신청</span>', '>시연 신청</span>')
  .replace('보호자와 어르신 정보는 돌봄 매칭과 리포트 제공에만 써요. 매니저에게는 꼭 필요한 정보만 전달해요.', '시연 내역은 이 기기에 저장돼요. 실제 개인정보나 사진을 입력하지 마세요.')
  .replace('window.innerWidth < 900', 'document.getElementById("app").clientWidth < 900'));
for (const file of extras) copyFileSync(new URL(file, mobile), new URL(file, out));

const files = ['index.html', 'style.css', ...originals, ...extras, '../fonts.css', '../files/PretendardVariable.woff2'];
const hash = createHash('sha256');
const assets = files.map(file => {
  hash.update(readFileSync(new URL(file, out)));
  return file === 'index.html' ? '/app/' : new URL(file, 'https://example.invalid/app/').pathname;
});
const worker = from('sw.js');
const revision = hash.update(worker).digest('hex').slice(0, 16);
put('sw.js', worker.replace('__REVISION__', revision).replace("['__ASSET_LIST__']", JSON.stringify(assets)));

const policy = from('../demo/_headers').split(/\r?\n/).find(line => line.includes('Content-Security-Policy:'));
const appPolicy = policy + "; manifest-src 'self'; worker-src 'self'";
appendFileSync(new URL('../_headers', out),
  '\n/app/\n' + appPolicy + '\n/app/index.html\n' + appPolicy +
  "\n/app/sw.js\n  Cache-Control: no-cache\n  Content-Security-Policy: default-src 'none'; connect-src 'self'\n" +
  '/app/manifest.webmanifest\n  Content-Type: application/manifest+json; charset=utf-8\n');
