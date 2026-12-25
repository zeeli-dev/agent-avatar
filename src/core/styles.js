import { STATES } from './parts.js';

const BADGED = STATES.filter((s) => s !== 'idle' && s !== 'sleeping');

// Colours of each state's badge, light and deep, and of the sparkles. A page can replace any of them with
// --agent-avatar-<state>-<a|b> and --agent-avatar-done-glow.
const TINTS = {
  working: ['#a3dcff', '#2f7ff6'],
  attention: ['#ffc494', '#f45120'],
  done: ['#b8f5c8', '#2f9e55'],
  sleeping: ['#c3cbe6', '#7d89b8'],
  error: ['#ffb0a8', '#e0303f'],
};
const GLOW = '#5fdc8e';

// Styles shared by every variant: layout, state palette, badges, sparkles,
// lite mode, offscreen pause and reduced motion. The figure itself is never moved by CSS.
//
// Only opacity and transform ever move, so the page's own thread has nothing to do with it. Every state has a
// badge of its own colour: one fades out while the next pops in. What repeats stops off screen (data-off), and
// where the machine has nothing to spare or the page part is closed (data-rest).
export const BASE = `
:host{display:inline-block;width:var(--size,96px);aspect-ratio:1;vertical-align:middle;line-height:0;contain:layout style;-webkit-tap-highlight-color:transparent}
.root{position:relative;width:100%;height:100%}
.art{position:absolute;left:-22%;top:-22%;width:144%;height:144%;pointer-events:none}
/* No graphics at all: a round friend with two eyes. */
[data-plain] .art{inset:12% 10% 13%;width:80%;height:75%;border-radius:46% 46% 42% 42%;background:radial-gradient(circle at 34% 45%,#170f29 7%,transparent 7.6%),radial-gradient(circle at 66% 45%,#170f29 7%,transparent 7.6%),radial-gradient(circle at 36% 24%,var(--c1),var(--c2) 55%,var(--c3))}
${Object.entries(TINTS)
  .map(([s, [a, b]]) => `.b-${s}{--a:var(--agent-avatar-${s}-a,${a});--b:var(--agent-avatar-${s}-b,${b})}`)
  .join('\n')}
.badge{position:absolute;left:71.7%;top:11.7%;width:16.7%;height:16.7%;border-radius:50%;display:grid;place-items:center;
  background:linear-gradient(var(--a),var(--b));box-shadow:0 1px 3px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.4);opacity:0;transition:opacity .2s}
.badge svg{width:62%;height:62%}
.b-working{left:66.7%;width:25%;height:13.3%;border-radius:99px;display:flex;justify-content:center;align-items:center;gap:9%}
.b-working i{width:15%;aspect-ratio:1;border-radius:50%;background:#fff}
${BADGED.map((s) => `[data-s=${s}] .b-${s}`).join(',')}{opacity:1;animation:pop .5s cubic-bezier(.3,1.7,.5,1)}
[data-s=attention] .b-attention svg{animation:nudge 1.4s .5s ease-in-out infinite}
[data-s=working] .b-working i{animation:dot 1s ease-in-out infinite}
.b-working i:nth-child(2){animation-delay:.15s}.b-working i:nth-child(3){animation-delay:.3s}
.spk{position:absolute;width:10%;aspect-ratio:1;opacity:0}
.spk svg{display:block;width:100%;height:100%;fill:var(--agent-avatar-done-glow,${GLOW})}
.spk:nth-of-type(1){left:6.7%;top:18.3%}
.spk:nth-of-type(2){left:86.5%;top:71.5%;width:7%;animation-delay:.6s!important}
.spk:nth-of-type(3){left:3.9%;top:40.6%;width:5.5%;animation-delay:1.2s!important}
[data-s=done] .spk{animation:twinkle 1.8s ease-in-out 10}

.zzz{position:absolute;left:68%;top:2%;width:30%;height:30%;opacity:0}
.zzz svg{position:absolute;left:0;bottom:0;width:46%;height:46%}
.zzz svg+svg{left:46%;bottom:44%;width:62%;height:62%}
[data-s=sleeping] .zzz{opacity:1}
[data-s=sleeping] .zzz svg{animation:drift 2.8s ease-in-out infinite}
[data-s=sleeping] .zzz svg+svg{animation-delay:.5s}
[data-badge=off] :is(.badge,.zzz){display:none}
@keyframes drift{0%{transform:translate(-12%,20%) scale(.7);opacity:0}35%,65%{opacity:1}100%{transform:translate(10%,-22%) scale(1.05);opacity:0}}
@keyframes dot{0%,60%,100%{transform:translateY(0);opacity:.55}30%{transform:translateY(-45%);opacity:1}}
@keyframes pop{0%{transform:scale(.2);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes nudge{0%,60%,100%{transform:rotate(0)}70%{transform:rotate(-14deg)}80%{transform:rotate(12deg)}90%{transform:rotate(-6deg)}}
@keyframes twinkle{0%,100%{transform:scale(.2) rotate(0);opacity:0}50%{transform:scale(1) rotate(45deg);opacity:1}}

/* Lite (small sizes): a still badge and no sparkles. */
.root[data-lite] :is(.badge,.badge *,.zzz *,.spk){animation:none!important}
.root[data-lite] .zzz{left:62%;width:38%;height:38%}
.root[data-off] *{animation-play-state:paused!important}
.root:is([data-off],[data-rest]) :is(.badge *,.zzz *,.spk){animation:none!important}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
