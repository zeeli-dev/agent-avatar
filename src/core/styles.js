import { STATES } from './parts.js';

// Colours of each state: badge light, badge deep, sparkles and glow. A page can replace any of
// them with --agent-avatar-<state>-<a|b|glow>.
const TINTS = {
  idle: ['#c9bcff', '#7c5cff', '#a594ff'],
  working: ['#a3dcff', '#2f7ff6', '#5cc0ff'],
  attention: ['#ffc494', '#f45120', '#ff8f4a'],
  done: ['#b8f5c8', '#2f9e55', '#5fdc8e'],
  sleeping: ['#c3cbe6', '#7d89b8', '#a9b4da'],
  error: ['#ffb0a8', '#e0303f', '#ff7a70'],
};

// Styles shared by every variant: layout, state palette, badges, sparkles,
// shared keyframes, lite mode, offscreen pause and reduced motion.
export const BASE = `
:host{display:inline-block;width:var(--size,96px);aspect-ratio:1;vertical-align:middle;line-height:0;contain:layout style;-webkit-tap-highlight-color:transparent}
.root{position:relative;width:100%;height:100%;transition:--a .5s,--b .5s,--glow .5s}
.bob,.squash{position:absolute;inset:0}
.art{position:absolute;left:-15%;top:-15%;width:130%;height:130%;transform-origin:50% 82%;pointer-events:none}
/* No graphics at all: a round friend with two eyes. */
[data-plain] .art{inset:12% 10% 13%;width:80%;height:75%;border-radius:46% 46% 42% 42%;background:radial-gradient(circle at 34% 45%,#170f29 7%,transparent 7.6%),radial-gradient(circle at 66% 45%,#170f29 7%,transparent 7.6%),radial-gradient(circle at 36% 24%,var(--c1),var(--c2) 55%,var(--c3))}
.bob,.squash{transform-origin:50% 87%}
${Object.entries(TINTS)
  .map(
    ([s, [a, b, glow]]) =>
      `.root[data-s=${s}]{--a:var(--agent-avatar-${s}-a,${a});--b:var(--agent-avatar-${s}-b,${b});--glow:var(--agent-avatar-${s}-glow,${glow})}`,
  )
  .join('\n')}
.shadow{position:absolute;left:26.7%;top:87%;width:46.6%;height:7.5%;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.32),transparent)}
.badge{position:absolute;left:71.7%;top:11.7%;width:16.7%;height:16.7%;border-radius:50%;display:grid;place-items:center;
  background:linear-gradient(var(--a),var(--b));box-shadow:0 1px 3px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.4);opacity:0;transform:scale(0)}
.badge svg{width:62%;height:62%}
.b-working{left:66.7%;width:25%;height:13.3%;border-radius:99px;display:flex;justify-content:center;align-items:center;gap:9%}
.b-working i{width:15%;aspect-ratio:1;border-radius:50%;background:#fff}
[data-s=working] .b-working,[data-s=done] .b-done{animation:pop .5s cubic-bezier(.3,1.7,.5,1) both}
[data-s=attention] .b-attention{animation:pop .5s cubic-bezier(.3,1.7,.5,1) both,nudge 1.4s .5s ease-in-out infinite}
[data-s=working] .b-working i{animation:dot 1s ease-in-out infinite}
.b-working i:nth-child(2){animation-delay:.15s}.b-working i:nth-child(3){animation-delay:.3s}
.spk{position:absolute;width:10%;aspect-ratio:1;opacity:0}
.spk svg{display:block;width:100%;height:100%;fill:var(--glow)}
.spk:nth-of-type(1){left:6.7%;top:18.3%}
.spk:nth-of-type(2){left:86.5%;top:71.5%;width:7%;animation-delay:.6s!important}
.spk:nth-of-type(3){left:3.9%;top:40.6%;width:5.5%;animation-delay:1.2s!important}
[data-s=done] .spk{animation:twinkle 1.8s ease-in-out infinite}

.zzz{position:absolute;left:68%;top:2%;width:30%;height:30%;opacity:0}
.zzz svg{position:absolute;left:0;bottom:0;width:46%;height:46%}
.zzz svg+svg{left:46%;bottom:44%;width:62%;height:62%}
[data-s=sleeping] .zzz{opacity:1}
[data-s=sleeping] .zzz svg{animation:drift 2.8s ease-in-out infinite}
[data-s=sleeping] .zzz svg+svg{animation-delay:.5s}
[data-s=error] .b-error{animation:pop .5s cubic-bezier(.3,1.7,.5,1) both}
[data-badge=off] :is(.badge,.zzz){display:none}
[data-s=attention] .bob{animation:wiggle 1.4s ease-in-out infinite}
[data-s=done] .bob{animation:jump 1.8s cubic-bezier(.3,0,.5,1) infinite}
[data-s=done] .shadow{animation:shadow-jump 1.8s cubic-bezier(.3,0,.5,1) infinite}

/* data-m picks how the body works, data-r how it rests. */
[data-s=idle] .squash{animation:breathe 3.2s var(--phase,0s) ease-in-out infinite}
[data-s=sleeping] .squash{animation:doze 4.4s var(--phase,0s) ease-in-out infinite}
[data-s=error] .bob{animation:shiver 2.4s ease-in-out infinite}
[data-m=hop][data-s=working] .bob{animation:hop .62s cubic-bezier(.33,0,.67,1) infinite}
[data-m=hop][data-s=working] .squash{animation:squish .62s ease-in-out infinite}
[data-m=hop][data-s=working] .shadow{animation:shadow-hop .62s cubic-bezier(.33,0,.67,1) infinite}
[data-m=rock][data-s=working] .bob{animation:rock .9s ease-in-out infinite}
[data-m=wobble][data-s=working] .squash{animation:wobble .7s ease-in-out infinite}
[data-m=float][data-s=working] .bob,[data-r=float]:is([data-s=idle],[data-s=sleeping]) .bob{animation:float 1.2s ease-in-out infinite}
[data-r=float]:is([data-s=idle],[data-s=sleeping]) .bob{animation-duration:3.4s;animation-delay:var(--phase,0s)}
[data-r=float]:is([data-s=idle],[data-s=sleeping]) .shadow{animation:shadow-float 3.4s var(--phase,0s) ease-in-out infinite}
[data-m=float][data-s=working] .shadow{animation:shadow-float 1.2s ease-in-out infinite}
[data-s=done] .squash{animation:land 1.8s ease-in-out infinite}

@keyframes twirl{0%,100%{transform:none}14%{transform:scale(1.1,.86)}35%{transform:translateY(-9%) scale(.96,1.05)}70%{transform:translateY(-7%)}86%{transform:scale(1.09,.9)}}
@keyframes pop-in{0%{transform:scale(.55)}100%{transform:none}}
@keyframes drift{0%{transform:translate(-12%,20%) scale(.7);opacity:0}35%,65%{opacity:1}100%{transform:translate(10%,-22%) scale(1.05);opacity:0}}
@keyframes doze{50%{transform:scale(1.05,.95)}}
@keyframes shiver{0%,70%,100%{transform:translateX(0)}76%{transform:translateX(-2.2%)}82%{transform:translateX(2.2%)}88%{transform:translateX(-1.6%)}94%{transform:translateX(1%)}}
@keyframes squish{0%,100%{transform:scale(1.08,.92)}22%{transform:scale(.95,1.06)}50%{transform:scale(1)}}
@keyframes land{0%,100%{transform:scale(1)}6%{transform:scale(1.12,.88)}14%{transform:scale(.93,1.08)}30%{transform:scale(1)}40%{transform:scale(1.1,.9)}48%{transform:scale(1)}}
@keyframes rock{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
@keyframes wobble{0%,100%{transform:scale(1.07,.94) skewX(-2deg)}50%{transform:scale(.95,1.06) skewX(2deg)}}
@keyframes boing{0%{transform:none}18%{transform:scale(1.16,.8)}40%{transform:translateY(-10%) scale(.9,1.12)}62%{transform:scale(1.1,.88)}80%{transform:scale(.97,1.04)}100%{transform:none}}
@keyframes dot{0%,60%,100%{transform:translateY(0);opacity:.55}30%{transform:translateY(-45%);opacity:1}}
@keyframes pop{0%{transform:scale(.2);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes nudge{0%,60%,100%{transform:rotate(0)}70%{transform:rotate(-14deg)}80%{transform:rotate(12deg)}90%{transform:rotate(-6deg)}}
@keyframes twinkle{0%,100%{transform:scale(.2) rotate(0);opacity:0}50%{transform:scale(1) rotate(45deg);opacity:1}}
@keyframes float{50%{transform:translateY(-3%)}}
@keyframes shadow-float{50%{transform:scale(.88);opacity:.75}}
@keyframes hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-6%)}}
@keyframes shadow-hop{50%{transform:scale(.78);opacity:.6}}
@keyframes jump{0%,45%,100%{transform:translateY(0)}20%{transform:translateY(-11%)}}
@keyframes shadow-jump{0%,45%,100%{transform:scale(1)}20%{transform:scale(.7);opacity:.5}}
@keyframes wiggle{0%,45%,100%{transform:rotate(0)}8%{transform:rotate(-8deg)}16%{transform:rotate(7deg)}24%{transform:rotate(-5deg)}32%{transform:rotate(3deg)}}
@keyframes breathe{50%{transform:scale(1.035,.965)}}

/* Lite (small sizes): no breathing, one body loop for the states that have one, static badge, no sparkles. */
.root[data-lite] :is(.squash,.shadow,.badge,.badge *,.zzz *,.spk),.root[data-lite]:is([data-s=idle],[data-s=sleeping]) .bob{animation:none!important}
${STATES.map((s) => `.root[data-lite][data-s=${s}] .b-${s}`).join(',')}{opacity:1;transform:none}
.root[data-lite] .shadow{display:none}
.root[data-lite] .zzz{left:62%;width:38%;height:38%}
/* Moments. */
.root:is([data-act=trick],[data-act=laugh],[data-act=wow]) .squash{animation:boing .85s ease-in-out!important}
.root[data-act=twirl] .squash{animation:twirl .95s cubic-bezier(.35,0,.2,1)!important}
.root[data-act=pop] .squash{animation:pop-in .5s cubic-bezier(.3,1.5,.5,1)!important}
.root[data-off] *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.badge{opacity:0}
  ${STATES.map((s) => `[data-s=${s}] .b-${s}`).join(',')}{opacity:1;transform:none}}`;
