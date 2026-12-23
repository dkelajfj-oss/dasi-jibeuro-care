import { copyFileSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';

// Pages runs npm run build at the repository root and publishes only out/.
const output = new URL('./out/', import.meta.url);
rmSync(output, { recursive: true, force: true });
mkdirSync(new URL('files/', output), { recursive: true });
for (const file of ['index.html', 'app.js', 'style.css', 'care-meal.png',
                    'care-hospital.png', 'care-meds.png', '_headers', '404.html']) {
  copyFileSync(new URL('./demo/' + file, import.meta.url), new URL(file, output));
}

const pretendard = new URL('./node_modules/pretendard/dist/web/variable/', import.meta.url);
const hahmlet = new URL('./node_modules/@fontsource-variable/hahmlet/', import.meta.url);
const license = readFileSync(new URL('LICENSE', hahmlet), 'utf8');
const body = readFileSync(new URL('pretendardvariable.css', pretendard), 'utf8')
  .replace('Pretendard Variable', 'Pretendard').replace('./woff2/', './files/');
const titles = readFileSync(new URL('index.css', hahmlet), 'utf8')
  .replaceAll('Hahmlet Variable', 'Hahmlet');
copyFileSync(new URL('woff2/PretendardVariable.woff2', pretendard),
             new URL('files/PretendardVariable.woff2', output));
for (const [, file] of titles.matchAll(/url\(\.\/files\/([\w-]+\.woff2)\)/g)) {
  copyFileSync(new URL('files/' + file, hahmlet), new URL('files/' + file, output));
}
writeFileSync(new URL('fonts.css', output), body + '\n/*\n' + license + '\n*/\n' + titles);
await import('./build-care.mjs');
await import('./build-app.mjs');
