// Builds the animated profile header: assets/header-dark.svg and assets/header-light.svg.
//
//   node scripts/header.mjs            rebuild both files
//   node scripts/header.mjs 1 8.7 12   also write a page with still frames at these seconds
//
// After a change, raise the ?v= number in README.md. GitHub caches the image for about 5 minutes.
// The motion stops for people who turned off animations on their system.
//
// glyphs.json holds the letter shapes as outlines (code point -> path, em size 100). They come
// from Cascadia Mono by Microsoft, SIL Open Font License 1.1: https://github.com/microsoft/cascadia-code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = import.meta.dirname, assets = path.join(here, '..', 'assets');
const G = JSON.parse(fs.readFileSync(path.join(here, 'glyphs.json'), 'utf8'));
const ADV = 0.5859375, r = n => +n.toFixed(1);
// text as outlines, so it looks the same on every system
function glyph(ch, size, w) {
  const k = size / 100;
  return G[w]['u' + ch.codePointAt(0)].replace(/^F1/, '').replace(/-?\d+(\.\d+)?(e-?\d+)?/gi, n => r(n * k) || 0).replace(/ ?([a-zA-Z]) ?/g, '$1');
}
function text(s, x, y, size, w, anchor = 'start') {
  const W = s.length * ADV * size; if (anchor === 'middle') x -= W / 2;
  return [...s].map((c, i) => c === ' ' ? '' : `<path transform="translate(${r(x + i * ADV * size)} ${y})" d="${glyph(c, size, w)}"/>`).join('');
}
const themes = {
  dark:  { ink: '#e6edf3', mut: '#9198a1', line: '#3d444d', panel: '#151b23', ok: '#3ddc97', bad: '#ff6b61' },
  light: { ink: '#1f2328', mut: '#59636e', line: '#c4ccd4', panel: '#f6f8fa', ok: '#0a8f5b', bad: '#d1242f' },
};
const T = 11, CY = 126, BX = 650, SX = 880, MX = 1080, BY = [40, 126, 212];
// one packet every 2.2 s. The middle agent gets blocked once, then tries again.
const runs = [{ b: 0 }, { b: 2 }, { b: 0 }, { b: 1, bad: true }, { b: 1 }].map((p, i) => ({ ...p, i, s: i === 4 ? 9.4 : i * 2.2 }));
const D = { go: 0.15, gate: 1.3, verdict: 1.95, leave: 2.1, me: 2.85, out: 3.2, end: 3.95 };
const pc = t => +(t / T * 100).toFixed(2);
const ease = u => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
const lane = (b, u) => {
  const p = [[BX + 26, BY[b]], [BX + 120, BY[b]], [SX - 130, CY], [SX, CY]], v = 1 - u;
  return [0, 1].map(k => r(v ** 3 * p[0][k] + 3 * v * v * u * p[1][k] + 3 * v * u * u * p[2][k] + u ** 3 * p[3][k]));
};
const kf = (name, rows) => `@keyframes ${name}{${rows.map(([t, css]) => `${typeof t === 'string' ? t : pc(t) + '%'}{${css}}`).join('')}}`;
const at = (x, y, s, o) => `transform:translate(${x}px,${y}px) scale(${s});opacity:${o}`;
let css = '', K = [];
const use = (name, rows) => { K.push(kf(name, rows)); };
const delay = s => `${r(s - T)}s`;

for (const b of [0, 1, 2]) {           // agent to checks
  const rows = [[0, at(...lane(b, 0), 0, 0)], [D.go, at(...lane(b, 0), 1, 1)]];
  for (let k = 1; k <= 16; k++) rows.push([D.go + (D.gate - D.go) * k / 16, at(...lane(b, ease(k / 16)), 1, 1)]);
  rows.push([D.verdict, at(SX, CY, 1, 1)], [D.verdict + .02, at(SX, CY, 1, 0)], ['100%', at(SX, CY, 1, 0)]);
  use('in' + b, rows);
}
{ // checks to me to the outside
  const rows = [['0%', at(SX, CY, 1, 0)], [D.verdict, at(SX, CY, .6, 0)], [D.verdict + .02, at(SX, CY, 1.45, 1)], [D.leave, at(SX, CY, 1, 1)]];
  for (let k = 1; k <= 8; k++) rows.push([D.leave + (D.me - D.leave) * k / 8, at(r(SX + (MX - SX) * ease(k / 8)), CY, k > 6 ? r(1 - (k - 6) * .3) : 1, 1)]);
  rows.push([D.me + .02, at(MX, CY, .3, 0)], [D.out, at(MX + 20, CY, .6, 0)], [D.out + .1, at(MX + 34, CY, 1, 1)], [D.end - .3, at(1160, CY, 1, 1)], [D.end, at(1190, CY, .8, 0)], ['100%', at(1190, CY, .8, 0)]);
  use('out', rows);
}
const flash = (n, a, b, c, d) => use(n, [['0%', 'opacity:0'], [a, 'opacity:0'], [b, 'opacity:1'], [c, 'opacity:1'], [d, 'opacity:0'], ['100%', 'opacity:0']]);
flash('ok', D.verdict - .02, D.verdict + .03, D.verdict + .3, D.verdict + .95);
flash('no', D.verdict - .02, D.verdict + .03, D.verdict + .7, D.verdict + 1.3);
flash('oops', D.verdict + .1, D.verdict + .12, D.verdict + .82, D.verdict + .84);
use('eyes', [['0%', 'opacity:1'], [D.verdict + .1, 'opacity:1'], [D.verdict + .12, 'opacity:0'], [D.verdict + .82, 'opacity:0'], [D.verdict + .84, 'opacity:1'], ['100%', 'opacity:1']]);
use('scan', [['0%', 'transform:translateY(-70px);opacity:0'], [D.gate - .05, 'transform:translateY(-70px);opacity:0'], [D.gate, 'transform:translateY(-62px);opacity:1'], [D.verdict - .05, 'transform:translateY(62px);opacity:1'], [D.verdict, 'transform:translateY(66px);opacity:0'], ['100%', 'transform:translateY(66px);opacity:0']]);
use('shake', [['0%', 'transform:none'], [D.verdict, 'transform:none'], [D.verdict + .06, 'transform:translateX(-5px)'], [D.verdict + .13, 'transform:translateX(4px)'], [D.verdict + .2, 'transform:translateX(-2px)'], [D.verdict + .28, 'transform:none'], ['100%', 'transform:none']]);
use('tick', [['0%', 'stroke-dashoffset:34;opacity:0'], [D.me - .02, 'stroke-dashoffset:34;opacity:0'], [D.me, 'stroke-dashoffset:34;opacity:1'], [D.me + .28, 'stroke-dashoffset:0;opacity:1'], [D.me + 1, 'stroke-dashoffset:0;opacity:1'], [D.me + 1.3, 'stroke-dashoffset:0;opacity:0'], ['100%', 'stroke-dashoffset:0;opacity:0']]);
use('ring', [['0%', 'transform:scale(1);opacity:0'], [D.me + .1, 'transform:scale(1);opacity:0'], [D.me + .15, 'transform:scale(1);opacity:.9'], [D.me + .9, 'transform:scale(1.55);opacity:0'], ['100%', 'transform:scale(1.55);opacity:0']]);
use('look', [['0%', 'transform:translateX(4px)'], [D.gate - .2, 'transform:translateX(4px)'], [D.gate + .1, 'transform:none'], [T - .35, 'transform:none'], [T - .1, 'transform:translateX(4px)'], ['100%', 'transform:translateX(4px)']]);
use('hop', [['0%', 'transform:translateX(3px)'], [.12, 'transform:translateX(5px)'], [.4, 'transform:none'], [T - .3, 'transform:none'], [T - .12, 'transform:translateX(-4px)'], ['100%', 'transform:translateX(3px)']]);
const bits = [[-26, 46], [-9, 62], [12, 56], [29, 42]];
bits.forEach(([dx, dy], i) => {
  const s = [[-4, -4], [-4, 4], [4, -4], [4, 4]][i], q = (u, o) => `transform:translate(${r(SX + s[0] + dx * u)}px,${r(CY + s[1] - 34 * u + (dy + 34) * u * u)}px) rotate(${r(u * dx * 7)}deg);opacity:${o}`;
  use('bit' + i, [['0%', q(0, 0)], [D.verdict + .28, q(0, 0)], [D.verdict + .3, q(0, 1)], ...[.2, .4, .6, .8].map(u => [D.verdict + .3 + .75 * u, q(u, u > .7 ? .6 : 1)]), [D.verdict + 1.05, q(1, 0)], ['100%', q(1, 0)]]);
});

const shield = `M880 66C895 79 911 85 928 86V128C928 157 909 175 880 187C851 175 832 157 832 128V86C849 85 865 79 880 66Z`;
const anim = (n, s, extra = '') => `style="animation:${n} ${T}s linear ${delay(s)} infinite${extra}"`;

function build(name) {
  const c = themes[name];
  // headline: every letter runs through a few cipher glyphs, then locks in
  const H = 92, hy = 122, word = 'Grüezi', noise = ['#7x$k', '%4&A9', '0#Z?f2', '8*@e%6', '$1K<#0', '3&=x7%'];
  let head = '';
  [...word].forEach((ch, i) => {
    const x = r(i * ADV * H), seq = [...noise[i], ...noise[(i + 2) % 6]].slice(0, 4 + i * 1.2 | 0), step = .085, end = .25 + seq.length * step;
    head += `<path class="l" style="animation-delay:${end.toFixed(2)}s" transform="translate(${x} ${hy})" d="${glyph(ch, H, 'Bold')}"/>`;
    seq.forEach((g, k) => head += `<path class="c" style="animation-delay:${(.25 + k * step).toFixed(2)}s" transform="translate(${x} ${hy})" d="${glyph(g, H, 'Normal')}"/>`);
  });
  const bot = b => {
    const y = BY[b], mine = runs.filter(p => p.b === b), bad = mine.find(p => p.bad);
    // each send gets its own nested group, so the moves add up
    const wrap = (n, inner) => mine.reduce((a, p) => `<g ${anim(n, p.s)}>${a}</g>`, inner);
    const open = `<g ${bad ? anim('eyes', bad.s) : ''}><g class="blink" style="animation-delay:-${b * 1.7 + .4}s"><rect x="-12" y="-5" width="6" height="11" rx="3"/><rect x="6" y="-5" width="6" height="11" rx="3"/></g></g>`;
    const x = bad ? `<g class="hide" ${anim('oops', bad.s)} fill="none" stroke="${c.bad}" stroke-width="3" stroke-linecap="round"><path d="M-13-3l7 7m0-7l-7 7M6-3l7 7m0-7l-7 7"/></g>` : '';
    return `<g transform="translate(${BX} ${y})">${wrap('hop', `<path d="M0-20v-7" stroke="${c.mut}" stroke-width="3"/><circle cy="-30" r="4" fill="${c.ok}"/><rect x="-26" y="-20" width="52" height="40" rx="12" fill="${c.panel}" stroke="${c.mut}" stroke-width="3"/><g fill="${c.ink}">${wrap('look', open)}${x}</g>`)}</g>`;
  };
  const P = (cls, a, still) => `<g ${still ? `transform="translate(${still})"` : 'class="hide"'} ${a}><rect class="${cls}" x="-9" y="-9" width="18" height="18" rx="5"/></g>`;
  const goods = runs.filter(p => !p.bad), bad = runs.find(p => p.bad);
  const still = [lane(0, .5).join(' '), lane(2, .42).join(' ')];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 276" width="1200" height="276" role="img" aria-labelledby="t d">
<title id="t">Grüezi. AI / Security / Infrastructure, Central Switzerland</title>
<desc id="d">Three AI agents send work to a shield that checks it. Bad work gets blocked. Good work goes on to my OK and then ships.</desc>
<style>
.l{animation:lock .01s linear backwards}.c{opacity:0;animation:blip .085s linear}
@keyframes lock{from{opacity:0}}@keyframes blip{from,to{opacity:1}}
.wave{transform-origin:392px 118px;animation:pop .35s cubic-bezier(.3,1.6,.5,1) 1.35s backwards,wave 7s ease-in-out 1.7s infinite}
@keyframes pop{from{transform:scale(0);opacity:0}}
@keyframes wave{0%,18%,100%{transform:none}3%,9%{transform:rotate(16deg)}6%,12%{transform:rotate(-9deg)}15%{transform:rotate(6deg)}}
.blink{animation:blink 5.1s linear infinite}@keyframes blink{0%,95%,100%{transform:none}97.5%{transform:scaleY(.1)}}
.hide{opacity:0}.raw{fill:${c.panel};stroke:${c.ink};stroke-width:3}.good{fill:${c.ok}}.bad{fill:${c.bad}}
${K.join('\n')}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<defs><linearGradient id="f" gradientUnits="userSpaceOnUse" x1="1108" x2="1196" y1="0" y2="0"><stop stop-color="${c.line}"/><stop offset="1" stop-color="${c.line}" stop-opacity="0"/></linearGradient>
<linearGradient id="s" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${c.ok}" stop-opacity="0"/><stop offset="1" stop-color="${c.ok}" stop-opacity=".35"/></linearGradient>
<clipPath id="k"><path d="${shield}"/></clipPath></defs>
<g fill="${c.ink}">${head.replaceAll('class="c"', `class="c" fill="${c.ok}"`)}</g>
<text class="wave" x="338" y="118" font-size="66" font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif">👋</text>
<g fill="${c.ink}">${text('AI / Security / Infrastructure', 1, 182, 30, 'SemiBold')}</g>
<g fill="${c.mut}">${text('Central Switzerland', 1, 222, 23, 'Normal')}${text('agents', BX, 266, 21, 'Normal', 'middle')}${text('checks', SX, 266, 21, 'Normal', 'middle')}${text('my OK', MX, 266, 21, 'Normal', 'middle')}</g>
<g fill="none" stroke="${c.line}" stroke-width="3">${BY.map(y => `<path d="M${BX + 26} ${y}C${BX + 120} ${y} ${SX - 130} ${CY} ${SX} ${CY}"/>`).join('')}<path d="M${SX} ${CY}H${MX}"/><path d="M1108 ${CY}H1196" stroke="url(#f)"/></g>
<g ${anim('shake', bad.s)}><path d="${shield}" fill="${c.panel}" stroke="${c.mut}" stroke-width="3.5" stroke-linejoin="round"/>
<g clip-path="url(#k)">${runs.map(p => `<g class="hide" ${anim('scan', p.s)}><rect x="832" y="${CY - 40}" width="96" height="40" fill="url(#s)"/><rect x="832" y="${CY - 2}" width="96" height="3" fill="${c.ok}"/></g>`).join('')}</g>
<g fill="none" stroke-width="5" stroke-linejoin="round">${goods.map(p => `<path class="hide" ${anim('ok', p.s)} stroke="${c.ok}" d="${shield}"/>`).join('')}<path class="hide" ${anim('no', bad.s)} stroke="${c.bad}" d="${shield}"/></g></g>
<g transform="translate(${MX} ${CY})" fill="none" stroke-width="3">${goods.map(p => `<circle class="hide" ${anim('ring', p.s)} r="28" stroke="${c.ok}"/>`).join('')}<circle r="28" fill="${c.panel}" stroke="${c.mut}"/><g stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M-11 1l8 8L12-8" stroke="${c.line}"/>${goods.map((p, i) => `<path ${i ? 'class="hide"' : ''} ${anim('tick', p.s)} stroke-dasharray="34" d="M-11 1l8 8L12-8" stroke="${c.ok}"/>`).join('')}</g></g>
${runs.map((p, i) => P('raw', anim('in' + p.b, p.s), still[i])).join('')}
${[0, 1, 2].map(bot).join('\n')}
${goods.map((p, i) => P('good', anim('out', p.s), i ? '' : `985 ${CY}`)).join('')}
${P('bad', anim('dead', bad.s))}
${bits.map((_, i) => `<g class="hide" ${anim('bit' + i, bad.s)}><rect class="bad" x="-4.5" y="-4.5" width="9" height="9" rx="2.5"/></g>`).join('')}
</svg>
`;
}
use('dead', [['0%', at(SX, CY, 1, 0)], [D.verdict, at(SX, CY, 1, 0)], [D.verdict + .02, at(SX, CY, 1.45, 1)], [D.verdict + .15, at(SX, CY, 1, 1)], [D.verdict + .28, at(SX, CY, 1.1, 1)], [D.verdict + .3, at(SX, CY, 1, 0)], ['100%', at(SX, CY, 1, 0)]]);
for (const n of ['dark', 'light']) { const s = build(n); fs.writeFileSync(path.join(assets, `header-${n}.svg`), s); console.log(n, (s.length / 1024).toFixed(1) + ' KB'); }

// still frames for checking the timing
const times = process.argv.slice(2).map(Number);
const cell = (n, t) => `<div style="background:${n === 'dark' ? '#0d1117' : '#fff'};padding:14px" data-t="${t}"><template shadowrootmode="open"><style>svg{width:100%;height:auto;display:block}</style>${fs.readFileSync(path.join(assets, `header-${n}.svg`), 'utf8')}</template></div>`;
if (times.length) {
  const out = path.join(os.tmpdir(), 'header-frames.html');
  fs.writeFileSync(out, `<meta charset=utf8><style>body{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#888}svg{width:100%;height:auto;display:block}</style>${times.map((t, i) => cell(i % 4 < 2 ? 'dark' : 'light', t)).join('')}<script>for(const d of document.querySelectorAll('[data-t]'))for(const a of d.shadowRoot.getAnimations()){a.pause();a.currentTime=d.dataset.t*1000}</script>`);
  console.log('frames: ' + out);
}
