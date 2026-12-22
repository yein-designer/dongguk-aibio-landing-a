// 첫 화면 큰 제목 그림 다시 만들기:  npm run make-title
//
// 왜 그림인가: GFC Red Spirit(경남FC 전용서체)은 수정·재배포가 금지라 글꼴 파일을 저장소·사이트에 올리지 않는다.
// 대신 이 컴퓨터에 설치된 글꼴로 제목 글자 모양을 선 그림(SVG)으로 바꿔 저장한다. 저장소에는 그림만 올라간다.
//
// 쓰는 법
//   1. 제목 문구는 src/data/site.ts 의 copy.hero.제목 에서 고친다.
//   2. GFC Red Spirit Bold 가 설치된 컴퓨터에서 `npm run make-title` 을 실행한다.
//   3. src/assets/hero-title.svg 가 새로 만들어진다. 화면에서 확인 후 커밋한다.
// 글꼴이 다른 곳에 있으면:  GFC_FONT="D:/폰트/GFCRedSpirit-Bold.otf" npm run make-title
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src/assets/hero-title.svg');

// 시안 값 (Figma A안 S1 제목): 64px, 자간 -2%, 줄 간격 120%. 화면 크기는 CSS(--fs-hero)가 정하고, 여기서는 모양 비율만 정한다
const SIZE = 64;
const TRACKING = -0.02;
const LINE = 1.2;

// 1) 제목 문구 읽기 (site.ts 의 hero.제목)
const siteTs = fs.readFileSync(path.join(ROOT, 'src/data/site.ts'), 'utf8');
const m = siteTs.match(/hero:\s*\{[^}]*?제목:\s*'([^']+)'/);
if (!m) fail('src/data/site.ts 에서 hero 제목을 찾지 못했어요.');
const text = m[1];

// 2) 설치된 글꼴 찾기
const candidates = [
  process.env.GFC_FONT,
  'C:/Windows/Fonts/GFCRedSpirit-Bold.otf',
  path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft/Windows/Fonts/GFCRedSpirit-Bold.otf'),
  path.join(os.homedir(), 'Library/Fonts/GFCRedSpirit-Bold.otf'),
  '/Library/Fonts/GFCRedSpirit-Bold.otf',
].filter(Boolean);
const fontPath = candidates.find((p) => fs.existsSync(p));
if (!fontPath) fail('GFC Red Spirit Bold 글꼴을 찾지 못했어요. 글꼴을 설치하거나 GFC_FONT 에 파일 위치를 적어 주세요.');
const font = opentype.parse(fs.readFileSync(fontPath).buffer);

// 3) 글자 배치 (커닝 + 자간)
const scale = SIZE / font.unitsPerEm;
const glyphs = font.stringToGlyphs(text);
const missing = [...text].filter((ch, i) => glyphs[i]?.index === 0 && ch.trim());
if (missing.length) fail(`글꼴에 없는 글자가 있어요: ${missing.join(' ')}`);
const asc = font.tables.hhea.ascender;
const desc = -font.tables.hhea.descender;
const height = SIZE * LINE;
const baseline = (height - (asc + desc) * scale) / 2 + asc * scale;
let x = 0;
const parts = [];
glyphs.forEach((g, i) => {
  const d = g.getPath(x, baseline, SIZE).toPathData(2);
  if (d) parts.push(d);
  x += g.advanceWidth * scale;
  if (i < glyphs.length - 1) x += font.getKerningValue(g, glyphs[i + 1]) * scale + TRACKING * SIZE;
});
const width = Math.ceil(x * 100) / 100;

// 4) SVG 저장. 색(가로 그라데이션 회색→흰색→회색)은 시안 값
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height.toFixed(1)}" width="${width}" height="${height.toFixed(1)}" data-text="${text}">
<!-- 자동 생성 파일: 직접 고치지 말고 npm run make-title 로 다시 만드세요. 문구: ${text} -->
<defs><linearGradient id="hero-title-g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#a9b0ba"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#a9b0ba"/></linearGradient></defs>
<path fill="url(#hero-title-g)" d="${parts.join('')}"/>
</svg>
`;
fs.writeFileSync(OUT, svg);
console.log(`완료: "${text}" → src/assets/hero-title.svg (${width}×${height.toFixed(1)})`);

function fail(msg) {
  console.error(`제목 그림을 만들지 못했어요: ${msg}`);
  process.exit(1);
}
