/**
 * Google Play listing images: feature graphic (1024x500) and phone screenshots
 * (1080x1920, a title over a real screen from store/raw). Run: npm run store
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// @ts-expect-error: the package has no types
import opentype from 'opentype.js';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { playerPortrait, Portrait } from '../src/ui/components/Portrait';

const root = process.cwd();
const out = join(root, 'store');
const O = '#1B1D22';

const buf = readFileSync(join(root, 'node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff'));
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

/** Outlined game lettering, centred at cx. */
function lettering(text: string, size: number, cx: number, baseline: number, fill = '#FFFFFF') {
  const d = font.getPath(text, cx - font.getAdvanceWidth(text, size) / 2, baseline, size).toPathData(2);
  const w = size * 0.16;
  return `<path d="${d}" transform="translate(0 ${size * 0.06})" fill="${O}" stroke="${O}" stroke-width="${w}" stroke-linejoin="round"/>
    <path d="${d}" fill="${O}" stroke="${O}" stroke-width="${w}" stroke-linejoin="round"/><path d="${d}" fill="${fill}"/>`;
}

function carpet(w: number, h: number, step: number) {
  let d = '';
  for (let x = step / 2; x < w; x += step) d += `M${x} 0 V${h} `;
  for (let y = step / 2; y < h; y += step) d += `M0 ${y} H${w} `;
  return `<rect width="${w}" height="${h}" fill="#22385C"/><path d="${d}" stroke="#FFFFFF" stroke-opacity="0.06" stroke-width="4"/>`;
}

/** The player's avatar at a rank, in its framed box. */
function avatar(rank: number, x: number, y: number, w: number) {
  const { bg, p } = playerPortrait(rank);
  const h = w * 1.12;
  const face = renderToStaticMarkup(<Portrait p={p} height={118} />).replace(/^<svg[^>]*>/, `<svg x="${x}" y="${y + h * 0.04}" width="${w}" height="${h * 0.96}" viewBox="0 0 100 118" preserveAspectRatio="xMidYMax slice">`);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${bg}"/>${face}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="none" stroke="${O}" stroke-width="9"/>`;
}

const svg = (w: number, h: number, body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);

async function feature() {
  // Intern, Manager, CEO, Reptilian CEO.
  const ranks = [0, 5, 11, 23];
  const w = 160;
  const gap = 56;
  const x0 = (1024 - ranks.length * w - (ranks.length - 1) * gap) / 2;
  const y = 262;
  const faces = ranks.map((r, i) => {
    const x = x0 + i * (w + gap);
    const ax = x + w + gap / 2;
    const ay = y + w * 0.56;
    const arrow = i < ranks.length - 1 ? `<path d="M${ax - 13} ${ay - 20} L${ax + 15} ${ay} L${ax - 13} ${ay + 20}Z" fill="#7BD650" stroke="${O}" stroke-width="7" stroke-linejoin="round"/>` : '';
    return avatar(r, x, y, w) + arrow;
  });
  const body = carpet(1024, 500, 84) + lettering('SYNERGY', 132, 512, 148) + lettering('CORPORATE TYCOON', 58, 512, 222, '#F6C343') + faces.join('');
  await sharp(svg(1024, 500, body)).flatten({ background: '#22385C' }).png().toFile(join(out, 'feature-graphic-1024x500.png'));
}

const SHOTS: { raw: string; title: [string, string]; bg: string }[] = [
  { raw: 'office', title: ['HIRE INTERNS', 'BUILD AN EMPIRE'], bg: '#2F8BD6' },
  { raw: 'cvs', title: ['COLLECT 130 CVs', 'LEVEL UP YOUR TEAM'], bg: '#8A5530' },
  { raw: 'vision', title: ['GET NOTICED', 'GET PROMOTED'], bg: '#C99A22' },
  { raw: 'folder', title: ['MEET YOUR KPIs', 'OPEN FOLDERS'], bg: '#A82A1C' },
  { raw: 'reptilian', title: ['BECOME CEO', 'THEN GO REPTILIAN'], bg: '#4FA83A' },
];

async function screenshot({ raw, title, bg }: (typeof SHOTS)[number], i: number) {
  const W = 1080;
  const H = 1920;
  const top = 330;
  const w = 860;
  const src = sharp(join(out, 'raw', `${raw}.png`));
  const { width = 1, height = 1 } = await src.metadata();
  const h = Math.min(H - top, Math.floor((w * height) / width));
  const x = (W - w) / 2;
  const mask = svg(w, h, `<path d="M0 ${h} V48 a48 48 0 0 1 48 -48 H${w - 48} a48 48 0 0 1 48 48 V${h}Z" fill="#fff"/>`);
  const screen = await sharp(await src.resize(w).png().toBuffer())
    .extract({ left: 0, top: 0, width: w, height: h })
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
  const back = `<rect width="${W}" height="${H}" fill="${bg}"/><path d="M0 0 H${W} V520 L0 900Z" fill="#FFFFFF" fill-opacity="0.1"/>
    ${lettering(title[0], 104, W / 2, 142)}${lettering(title[1], 78, W / 2, 256, '#FFE08A')}
    <rect x="${x - 14}" y="${top - 14}" width="${w + 28}" height="${H}" rx="60" fill="${O}"/>`;
  await sharp(svg(W, H, back))
    .composite([{ input: screen, left: x, top }])
    .removeAlpha()
    .png()
    .toFile(join(out, `screenshot-${i + 1}-${raw}.png`));
}

await Promise.all([feature(), ...SHOTS.map(screenshot)]);
console.log('store images written to', out);
