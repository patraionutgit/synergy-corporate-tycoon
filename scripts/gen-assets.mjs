// Generates the original SYNERGY! logo (outlined wordmark on a briefcase) as SVG
// and rasterises the source images @capacitor/assets needs for the adaptive icon
// and splash screens. The wordmark is converted to paths with opentype.js, so no
// system font is needed. Run: npm run assets
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import opentype from 'opentype.js';
import sharp from 'sharp';

const root = process.cwd();
const out = join(root, 'assets');
mkdirSync(out, { recursive: true });

const fontBuf = readFileSync(join(root, 'node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff'));
const font = opentype.parse(fontBuf.buffer.slice(fontBuf.byteOffset, fontBuf.byteOffset + fontBuf.byteLength));

const O = '#1B1D22';

/** Wordmark path centred at (cx, baseline). */
function wordmark(text, size, cx, baseline) {
  const width = font.getAdvanceWidth(text, size);
  return font.getPath(text, cx - width / 2, baseline, size).toPathData(2);
}

/** Briefcase + wordmark, drawn in a 1024 box. `scale` shrinks it for safe zones. */
function logo({ scale = 1, withBg = false, bg = '#22385C' } = {}) {
  const word = wordmark('SYNERGY!', 168, 512, 610);
  const g = `
  <g transform="translate(512 512) scale(${scale}) translate(-512 -512)">
    <path d="M382 318 V262 a34 34 0 0 1 34 -34 H608 a34 34 0 0 1 34 34 V318" fill="none" stroke="${O}" stroke-width="40"/>
    <path d="M382 318 V262 a34 34 0 0 1 34 -34 H608 a34 34 0 0 1 34 34 V318" fill="none" stroke="#8A5530" stroke-width="18"/>
    <rect x="132" y="310" width="760" height="500" rx="64" fill="#A66A3D" stroke="${O}" stroke-width="28"/>
    <rect x="132" y="310" width="760" height="150" rx="64" fill="#8A5530"/>
    <rect x="132" y="310" width="760" height="500" rx="64" fill="none" stroke="${O}" stroke-width="28"/>
    <path d="M132 700 H892" stroke="#7A4A28" stroke-width="18"/>
    <rect x="452" y="672" width="120" height="80" rx="12" fill="#F6C343" stroke="${O}" stroke-width="20"/>
    <path d="${word}" transform="translate(0 0)" fill="${O}" stroke="${O}" stroke-width="44" stroke-linejoin="round"/>
    <path d="${word}" transform="translate(0 -10)" fill="#FFFFFF" stroke="${O}" stroke-width="22" stroke-linejoin="round" paint-order="stroke"/>
  </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${
    withBg ? `<rect width="1024" height="1024" fill="${bg}"/>${carpet()}` : ''
  }${g}</svg>`;
}

function carpet() {
  let lines = '';
  for (let i = 64; i < 1024; i += 128) {
    lines += `<path d="M${i} 0 V1024 M0 ${i} H1024" stroke="rgba(255,255,255,0.06)" stroke-width="6"/>`;
  }
  return lines;
}

const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#22385C"/>${carpet()}</svg>`;

const files = {
  'logo.svg': logo(),
  'icon-only.svg': logo({ scale: 0.92, withBg: true }),
  // Adaptive icon foreground: launchers show the central ~66%; 0.72 fills it without clipping in a squircle.
  'icon-foreground.svg': logo({ scale: 0.72 }),
  'icon-background.svg': bgSvg,
};

for (const [name, svg] of Object.entries(files)) writeFileSync(join(out, name), svg);

await sharp(Buffer.from(files['icon-only.svg'])).resize(1024, 1024).png().toFile(join(out, 'icon-only.png'));
await sharp(Buffer.from(files['icon-foreground.svg'])).resize(1024, 1024).png().toFile(join(out, 'icon-foreground.png'));
await sharp(Buffer.from(bgSvg)).resize(1024, 1024).png().toFile(join(out, 'icon-background.png'));

// Splash: logo centred on the carpet, 2732×2732.
const splashLogo = await sharp(Buffer.from(logo({ scale: 1 }))).resize(1100, 1100).png().toBuffer();
for (const name of ['splash.png', 'splash-dark.png']) {
  await sharp({ create: { width: 2732, height: 2732, channels: 4, background: '#22385C' } })
    .composite([{ input: splashLogo, gravity: 'center' }])
    .png()
    .toFile(join(out, name));
}

// Store listing icon (512×512) and in-app favicon.
await sharp(Buffer.from(files['icon-only.svg'])).resize(512, 512).png().toFile(join(out, 'play-store-icon-512.png'));
writeFileSync(join(root, 'public', 'favicon.svg'), files['icon-only.svg']);
console.log('assets written to', out);
