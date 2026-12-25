// Draws the profile images. Run: node assets/build.mjs
import { writeFileSync } from 'node:fs';

const W = 1000, H = 620, R = 44, EDGE = 12;     // one screen, its corner radius and white edge
const S = .46, TILT = -3;                       // each screen inside is about half the size, slightly turned
const TOP = 270, LX = 40, U = .72;              // laptop lid, side margin, head scale
const REST = 2.3, DIVE = 1.3;                   // seconds spent on a screen, seconds diving into the next

const FLOORS = [
  { bg: '#2F4BFF', ink: '#FFC4E1', lid: '#D9DCE3' },
  { bg: '#FFC21A', ink: '#E5341D', lid: '#2A2D6B', brow: [0, -9] },
  { bg: '#FF7DB8', ink: '#6A0F49', lid: '#C9F0DF', shades: true },
  { bg: '#1B1652', ink: '#6C5CE7', lid: '#A29BE6', brow: [4, 4], sleepy: true },
  { bg: '#12A576', ink: '#D2F56B', lid: '#0B4B3C', hide: true },
  { bg: '#FF6A3D', ink: '#FFE3B0', lid: '#B9D4FF', brow: [-8, -8], wide: true }
];
const N = FLOORS.length, STEP = REST + DIVE, TOTAL = N * STEP;
const n = v => +v.toFixed(2);

const DEFS = `
<radialGradient id="skin" gradientUnits="userSpaceOnUse" cx="210" cy="210" r="125" fx="210" fy="190"><stop stop-color="#FCDDC6"/><stop offset=".62" stop-color="#F3C6A5"/><stop offset="1" stop-color="#D9976F"/></radialGradient>
<linearGradient id="hair" gradientUnits="userSpaceOnUse" x1="170" y1="74" x2="230" y2="190"><stop stop-color="#7A4F3D"/><stop offset=".5" stop-color="#55342A"/><stop offset="1" stop-color="#3A221B"/></linearGradient>
<radialGradient id="iris"><stop stop-color="#A9785A"/><stop offset="1" stop-color="#4E3223"/></radialGradient>
<path id="lensL" d="M124 214C134 207 178 207 189 214C194 226 191 250 181 261C170 271 145 271 134 261C123 250 119 226 124 214Z"/>
<path id="lensR" d="M296 214C286 207 242 207 231 214C226 226 229 250 239 261C250 271 275 271 286 261C297 250 301 226 296 214Z"/>
<clipPath id="lenses"><use href="#lensL"/><use href="#lensR"/></clipPath>
<clipPath id="eyes"><ellipse cx="159" cy="238" rx="23" ry="14.5"/><ellipse cx="260" cy="238" rx="23" ry="14.5"/></clipPath>
<clipPath id="eyesW"><ellipse cx="159" cy="238" rx="24" ry="20"/><ellipse cx="260" cy="238" rx="24" ry="20"/></clipPath>
<g id="skull"><g fill="url(#skin)"><path d="M116 222C104 214 98 224 101 240C103 256 108 270 119 270ZM304 222C316 214 322 224 319 240C317 256 312 270 301 270Z"/><path d="M112 150C112 118 150 108 210 108S308 118 308 150L309 226C309 300 270 345 210 345S111 300 111 226Z"/></g>
<path d="M107.5 251v36M312.5 251v36" stroke="#E4E6EA" stroke-width="9"/><ellipse cx="110" cy="251" rx="8" ry="9.5" fill="#fff"/><ellipse cx="310" cy="251" rx="8" ry="9.5" fill="#fff"/>
<ellipse cx="210" cy="263" rx="15" ry="13" fill="#C47854" opacity=".28"/><ellipse cx="209" cy="259" rx="8" ry="6" fill="#FFF0E4" opacity=".7"/>
<path fill="url(#hair)" d="M118 212C111 201 106 178 107 158C107 149 109 143 112 138C109 122 114 101 138 93C156 87 165 80 184 76C222 70 262 76 283 95C296 102 301 112 300 121C314 134 315 172 311 192C310 202 306 209 302 213C300 196 299 180 291 167C286 157 283 150 276 144C243 150 205 137 176 141C158 144 146 144 139 150C129 163 122 184 118 212Z"/>
<g fill="none" stroke-linecap="round"><path stroke="#23110C" stroke-opacity=".45" stroke-width="3" d="M124 128C146 118 176 124 203 137M150 98C172 98 190 113 203 137M190 84C206 96 214 116 217 139M232 82C244 98 248 118 246 143M262 90C276 106 280 124 276 144M288 112C296 130 299 146 299 162M112 158C116 170 116 184 116 198"/><path stroke="#BE8C70" stroke-opacity=".4" stroke-width="5" d="M130 112C142 102 158 104 172 111M202 86C218 82 236 84 250 90M170 88C180 86 188 92 194 98"/></g></g>
<path id="browL" fill="#3E261D" d="M139 206C141 194 156 190 171 192C181 193 188 198 187 203C186 208 180 206 171 205C159 203 149 204 143 208C140 209 138 209 139 206Z"/>
<path id="browR" fill="#3E261D" d="M281 206C279 194 264 190 249 192C239 193 232 198 233 203C234 208 240 206 249 205C261 203 271 204 277 208C280 209 282 209 281 206Z"/>
<g id="frame" fill="none" stroke="#2F3035" stroke-width="5.6" stroke-linecap="round"><use href="#lensL"/><use href="#lensR"/><path d="M191 220C200 213 220 213 229 220M123 217L112 213M297 217L308 213"/></g>
<g id="hands" fill="#F3C6A5" stroke="#CF8E68" stroke-width="1.6">${[0, 1, 2, 3].flatMap(i => [-1, 1].map(s =>
  `<rect x="${203 + s * (118 + i * 15.5)}" y="${264 + [3, 0, 1, 5][i]}" width="14" height="24" rx="7"/>`)).join('')}</g>`;

function eyes(f) {
  const ry = f.wide ? 20 : 14.5, rx = f.wide ? 24 : 23, r = f.wide ? 11.5 : 13, p = f.wide ? 5 : 6.8;
  const each = fn => [159, 260].map(fn).join('');
  const lid = each(x => `<ellipse cx="${x}" cy="${238 - ry * 3}" rx="44" ry="${n(ry * 2.02)}"/>`);
  return `<g clip-path="url(#eyes${f.wide ? 'W' : ''})"><path fill="#fff" d="M120 210h180v60H120z"/>
<g class="gaze">${each(x => `<circle cx="${x}" cy="238" r="${r}" fill="url(#iris)"/><circle cx="${x}" cy="238" r="${p}" fill="#120B08"/><circle cx="${x - 4}" cy="233" r="3" fill="#fff"/>`)}</g>
<g fill="#E3AC87" stroke="#4A2A1E" stroke-width="2.6"${f.sleepy ? ` transform="translate(0 ${n(ry * 2.3 * .68)})"` : ' class="blink"'}>${lid}</g></g>
<path fill="none" stroke="#5A3526" stroke-width="2.6" d="${each(x => `M${x - rx} ${238 - ry * .1}A${rx} ${ry} 0 0 1 ${x + rx} ${238 - ry * .1}`)}"/>`;
}

function head(f) {
  const [l, r] = f.brow || [0, 0];
  const glass = f.shades
    ? `<g fill="#17181C"><use href="#lensL"/><use href="#lensR"/></g><g clip-path="url(#lenses)"><path class="gaze" fill="#fff" opacity=".28" d="M140 200h13l-20 75h-13zM160 200h5l-20 75h-5zM246 200h13l-20 75h-13zM266 200h5l-20 75h-5z"/></g>`
    : `${eyes(f)}<g fill="#fff" opacity=".12"><use href="#lensL"/><use href="#lensR"/></g>`;
  return `<use href="#skull"/><use href="#browL" y="${l}"/><use href="#browR" y="${r}"/>${glass}<use href="#frame"/>`;
}

// AHS: solid blocks with slots cut out. The head stands in the doorway of the H.
function letters(f) {
  const y = 38, h = TOP - y, door = 246 * U, hw = door + 130, gap = 12, w = (W - 2 * LX - hw - 2 * gap) / 2;
  const hx = LX + w + gap, sx = W - LX - w, q = h * .14, rs = h * .3;
  const P = (x, pts) => 'M' + pts.map(([a, b]) => `${n(x + a * w)} ${n(y + b * h)}`).join('L') + 'Z';
  return `<g fill="${f.ink}"><path fill-rule="evenodd" d="${P(LX, [[.24, 0], [.76, 0], [1, 1], [.64, 1], [.6, .76], [.4, .76], [.36, 1], [0, 1]])}${P(LX, [[.5, .2], [.585, .54], [.415, .54]])}"/>
<rect x="${n(hx)}" y="${y}" width="${n(hw)}" height="${h}" rx="14"/><rect x="${n(sx)}" y="${y}" width="${n(w)}" height="${h}" rx="${n(rs)}"/></g>
<path fill="${f.bg}" d="M${n(W / 2 - door / 2)} ${y - 1}h${n(door)}v${n(h * .24 + 1)}h${n(-door)}zM${n(W / 2 - door / 2)} ${n(y + h * .46)}h${n(door)}v${n(h * .54 + 1)}h${n(-door)}zM${n(sx + w * .36)} ${n(y + h * .33 - q / 2)}h${n(w * .64 + 1)}v${n(q)}h${n(-w * .64 - 1)}zM${n(sx - 1)} ${n(y + h * .67 - q / 2)}h${n(w * .64 + 1)}v${n(q)}h${n(-w * .64 - 1)}z"/>`;
}

function floor(f, i) {
  return `<g id="f${i}"><path fill="${f.bg}" d="M0 0h${W}v${H}H0z"/>${letters(f)}
<g transform="translate(${W / 2} ${TOP}) scale(${U}) translate(-210 -271)"><g${f.hide ? ' transform="translate(0 141)"' : ''}>${head(f)}</g></g>
<path fill="${f.lid}" d="M${LX} ${H}V${TOP + 34}a34 34 0 0 1 34 -34H${W - LX - 34}a34 34 0 0 1 34 34V${H}z"/>
<path fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="7" d="M${LX + 3.5} ${H}V${TOP + 34}a30.5 30.5 0 0 1 30.5 -30.5H${W - LX - 34}a30.5 30.5 0 0 1 30.5 30.5V${H}"/>
<use href="#hands" transform="translate(${W / 2} ${TOP}) scale(${U}) translate(-210 -271)"/></g>`;
}

// Where the next screen sits on the lid, and the point every screen shrinks towards.
const rad = TILT * Math.PI / 180, px = W / 2, py = TOP + (H - TOP) / 2 + 5;
const a = S * Math.cos(rad), b = S * Math.sin(rad);
const ex = px - (a * W / 2 - b * H / 2), ey = py - (b * W / 2 + a * H / 2);
const det = (1 - a) ** 2 + b * b, fx = ((1 - a) * ex - b * ey) / det, fy = (b * ex + (1 - a) * ey) / det;

// Screens nested in each other. The last ones repeat the first, so the loop has no seam.
let nest = '';
for (let k = N + 4; k >= 0; k--) {
  const inner = `<g clip-path="url(#screen)"><use href="#f${k % N}"/>${nest}</g>`;
  nest = k ? `<g transform="matrix(${[a, b, -b, a, ex, ey].map(v => +v.toFixed(5)).join(' ')})"><rect x="${-EDGE + 6}" y="${-EDGE + 18}" width="${W + 2 * EDGE}" height="${H + 2 * EDGE}" rx="${R + EDGE}" opacity=".2"/><rect x="${-EDGE}" y="${-EDGE}" width="${W + 2 * EDGE}" height="${H + 2 * EDGE}" rx="${R + EDGE}" fill="#fff"/>${inner}</g>` : inner;
}

const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const at = z => `transform:rotate(${+(-TILT * z).toFixed(3)}deg) scale(${+(S ** -z).toFixed(4)})`;
let dive = `0%{${at(0)}}`;
for (let k = 0; k < N; k++) for (let i = 0; i <= 26; i++) {
  dive += `${+((k * STEP + REST + DIVE * i / 26) / TOTAL * 100).toFixed(3)}%{${at(k + ease(i / 26))}}`;
}

const pc = s => +(s / STEP * 100).toFixed(1) + '%';
const CSS = `
.dive{animation:dive ${+TOTAL.toFixed(2)}s linear infinite}@keyframes dive{${dive}}
.gaze{transform:translate(0,2px);animation:gaze ${STEP}s ease-in-out infinite}
@keyframes gaze{0%,${pc(.35)}{transform:translate(0,2px)}${pc(.5)},${pc(.95)}{transform:translate(-9px,1px)}${pc(1.1)},${pc(1.6)}{transform:translate(9px,1px)}${pc(1.8)},100%{transform:translate(0,4px)}}
.blink{animation:blink ${STEP}s linear infinite}
@keyframes blink{0%,${pc(1.64)}{transform:none}${pc(1.71)}{transform:translateY(34px)}${pc(1.8)},100%{transform:none}}
@media (prefers-reduced-motion:reduce){.dive,.gaze,.blink{animation:none}}`;

const M = EDGE + 2;
writeFileSync(new URL('ahs.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-M} ${-M} ${W + 2 * M} ${H + 2 * M}" role="img" aria-label="AHS">
<style>${CSS}</style><defs>${DEFS}
<clipPath id="screen"><rect width="${W}" height="${H}" rx="${R}"/></clipPath>
${FLOORS.map(floor).join('\n')}</defs>
<rect x="${-EDGE}" y="${-EDGE}" width="${W + 2 * EDGE}" height="${H + 2 * EDGE}" rx="${R + EDGE}" fill="#fff"/>
<g clip-path="url(#screen)"><g transform="translate(${n(fx)} ${n(fy)})"><g class="dive"><g transform="translate(${n(-fx)} ${n(-fy)})">${nest}</g></g></g></g>
</svg>
`);

// Stickers. Text is stretched to a fixed width because images cannot load web fonts.
const text = (s, y, w) => `<text x="60" y="${y}" text-anchor="middle" textLength="${w}" lengthAdjust="spacingAndGlyphs" font-family="'Arial Black','Segoe UI Black',system-ui,sans-serif" font-weight="900" font-size="13" fill="#fff">${s}</text>`;
const sticker = (name, label, tilt, body, defs = '') => writeFileSync(new URL(name, import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" role="img" aria-label="${label}">
<defs>${defs}</defs><g transform="rotate(${tilt} 60 60)">${body}</g></svg>
`);

sticker('website.svg', 'ahsdev.com.tr', -8,
  `<circle cx="61" cy="63" r="52" opacity=".22"/><circle cx="60" cy="60" r="52" fill="#fff"/><circle cx="60" cy="60" r="46" fill="${FLOORS[0].bg}"/>
<g clip-path="url(#disc)"><g transform="translate(60 69) scale(.27) translate(-210 -271)">${head({})}</g><path fill="#16181D" d="M0 69h120v51H0z"/><use href="#hands" transform="translate(60 69) scale(.27) translate(-210 -271)"/></g>${text('ahsdev.com.tr', 87, 64)}`,
  DEFS + '<clipPath id="disc"><circle cx="60" cy="60" r="46"/></clipPath>');
sticker('linkedin.svg', 'LinkedIn', 7,
  `<rect x="13" y="15" width="96" height="96" rx="20" opacity=".22"/><rect x="12" y="12" width="96" height="96" rx="20" fill="#fff"/><rect x="18" y="18" width="84" height="84" rx="15" fill="#0A66C2"/>
<path transform="translate(33 21) scale(2.25)" fill="#fff" d="M8 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>${text('LinkedIn', 90, 60)}`);
