import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Freeze,
  Img,
  interpolate,
  OffthreadVideo,
  random,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {loadFont} from '@remotion/fonts';

/* ─── Design tokens ─────────────────────────────────────────── */
const C = {
  obsidian: '#050304',
  burgundy: '#5B0F1E',
  wine: '#2A0710',
  gold: '#C9A24A',
  champagne: '#F1DDAA',
  ember: '#FF9A3C',
};
const FR = 'Bodoni';

const fontsReady = Promise.all([
  loadFont({family: FR, url: staticFile('fonts/bodoni-moda-latin-400-italic.woff2'), weight: '400', style: 'italic'}),
  loadFont({family: FR, url: staticFile('fonts/bodoni-moda-latin-500-italic.woff2'), weight: '500', style: 'italic'}),
  loadFont({family: FR, url: staticFile('fonts/bodoni-moda-latin-500-normal.woff2'), weight: '500'}),
  loadFont({family: FR, url: staticFile('fonts/bodoni-moda-latin-700-normal.woff2'), weight: '700'}),
]);
void fontsReady;

/* ─── Timeline (frames @ 60fps) ─────────────────────────────── */
type Shot = {from: number; dur: number; src: 'burger' | 'bite'; start: number; title: string; sub: string};
const INTRO = 180;
// Burger preparation plays in full first, then the tasting, then the end card.
const SHOTS: Shot[] = [
  {from: 180, dur: 300, src: 'burger', start: 0.0, title: 'Couche après couche', sub: 'Chaque détail compte'},
  {from: 480, dur: 270, src: 'burger', start: 11.2, title: 'Grillé à la flamme', sub: 'Le goût du vrai feu'},
  {from: 750, dur: 210, src: 'burger', start: 20.2, title: 'Fondant', sub: 'Le fromage, sans compromis'},
  {from: 960, dur: 210, src: 'burger', start: 25.0, title: 'Signé\npar le chef', sub: 'Des recettes de caractère'},
  {from: 1170, dur: 240, src: 'burger', start: 29.8, title: 'Prêt\nà déguster', sub: 'Le moment est venu'},
  {from: 1410, dur: 498, src: 'bite', start: 0.0, title: 'La première\nbouchée', sub: 'Celle qu’on n’oublie pas'},
];
const END = {from: 1908, dur: 292};
const PHONE = '01 30 04 22 31';
const ADDRESS = ['32 Avenue de la République', 'Centre Commercial des Bougimôts, 78130 Les Mureaux'];
export const TOTAL = END.from + END.dur; // 2200 ≈ 36.7s
const CUTS = [INTRO, ...SHOTS.map((s) => s.from + s.dur)];

const ease = Easing.bezier(0.22, 1, 0.36, 1);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/* ─── Graded footage with slow push-in ───────────────────────── */
const Footage: React.FC<{src: string; start: number; dur: number; push?: number}> = ({src, start, dur, push = 0.07}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, dur], [1.02, 1.02 + push], clamp);
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <OffthreadVideo
        src={staticFile(src)}
        startFrom={Math.round(start * 60)}
        muted
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${s})`,
          filter: 'contrast(1.07) saturate(1.08) brightness(0.98)',
        }}
      />
    </AbsoluteFill>
  );
};

/* ─── Vertical clip in a framed panel over its own blur ───────── */
const BitePanel: React.FC<{dur: number; muted?: boolean}> = ({dur, muted = false}) => {
  const f = useCurrentFrame();
  const inP = interpolate(f, [0, 40], [0, 1], {...clamp, easing: ease});
  const s = interpolate(f, [0, dur], [1, 1.04], clamp);
  const W = 529, H = 940, X = 230, Y = 70;
  return (
    <AbsoluteFill style={{background: C.obsidian}}>
      <OffthreadVideo
        src={staticFile('bite.mp4')}
        muted
        style={{
          position: 'absolute', width: '100%', height: '100%', objectFit: 'cover',
          filter: 'blur(48px) brightness(0.42) saturate(0.85)', transform: 'scale(1.25)',
        }}
      />
      <AbsoluteFill style={{background: `linear-gradient(90deg, transparent 30%, ${C.wine}cc 100%)`}} />
      <div
        style={{
          position: 'absolute', left: X, top: Y, width: W, height: H, overflow: 'hidden',
          opacity: inP, transform: `translateY(${(1 - inP) * 40}px)`,
          boxShadow: `0 40px 120px rgba(0,0,0,0.7), 0 0 0 1px ${C.gold}`,
        }}
      >
        <OffthreadVideo
          src={staticFile('bite.mp4')}
          muted={muted}
          style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${s})`, filter: 'contrast(1.06) saturate(1.05)'}}
        />
      </div>
      {/* gold corner ticks */}
      {[[X - 18, Y - 18, 0], [X + W + 18, Y - 18, 90], [X + W + 18, Y + H + 18, 180], [X - 18, Y + H + 18, 270]].map(([x, y, r], i) => (
        <div key={i} style={{position: 'absolute', left: x, top: y, width: 34, height: 34, transform: `translate(-50%,-50%) rotate(${r}deg)`, opacity: inP}}>
          <div style={{position: 'absolute', left: 17, top: 17, width: 17 * inP, height: 1.5, background: C.gold}} />
          <div style={{position: 'absolute', left: 17, top: 17, width: 1.5, height: 17 * inP, background: C.gold}} />
        </div>
      ))}
    </AbsoluteFill>
  );
};

/* ─── Signature headline: gold wipe + self-drawing rule ──────── */
const Headline: React.FC<{title: string; sub: string; dur: number; big?: boolean; left?: number; bottom?: number}> = ({
  title, sub, dur, big = false, left = 130, bottom = 130,
}) => {
  const f = useCurrentFrame();
  const d = 24;
  const wipe = interpolate(f, [d, d + 42], [0, 100], {...clamp, easing: ease});
  const rule = interpolate(f, [d + 18, d + 60], [0, 1], {...clamp, easing: ease});
  const subIn = interpolate(f, [d + 36, d + 66], [0, 1], {...clamp, easing: ease});
  const out = interpolate(f, [dur - 26, dur - 4], [1, 0], clamp);
  const drift = interpolate(f, [0, dur], [0, 14], clamp);
  const size = big ? 124 : 112;
  return (
    <div style={{position: 'absolute', left, bottom, textAlign: 'left', opacity: out, transform: `translateX(${drift}px)`}}>
      <div
        style={{
          position: 'absolute', left: -140, right: -160, top: -90, bottom: -70, zIndex: -1,
          background: 'radial-gradient(ellipse 50% 50% at 45% 50%, rgba(5,3,4,0.62) 0%, rgba(5,3,4,0.35) 50%, transparent 75%)',
          filter: 'blur(18px)', opacity: Math.max(wipe / 100, subIn),
        }}
      />
      <div
        style={{
          fontFamily: FR, fontWeight: 700, fontSize: size, lineHeight: 1.02, letterSpacing: -1, whiteSpace: 'pre-line',
          backgroundImage: `linear-gradient(175deg, #FFF4D6 0%, ${C.champagne} 30%, ${C.gold} 62%, #8A6420 100%)`,
          WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
          filter: 'drop-shadow(0 6px 28px rgba(0,0,0,0.65))',
          clipPath: `inset(-20% ${100 - wipe}% -20% 0)`,
          paddingBottom: 10,
        }}
      >
        {title}
      </div>
      <div style={{display: 'flex', alignItems: 'center', gap: 22, marginTop: 20}}>
        <div style={{width: 7, height: 7, transform: `rotate(45deg) scale(${rule})`, background: C.gold}} />
        <div style={{width: 120 * rule, height: 1.5, background: `linear-gradient(270deg, transparent, ${C.gold})`}} />
      </div>
      <div
        style={{
          fontFamily: FR, fontStyle: 'italic', fontWeight: 400, fontSize: 42, color: C.champagne,
          letterSpacing: 0.5, marginTop: 16, opacity: subIn * 0.92, transform: `translateY(${(1 - subIn) * 12}px)`,
          textShadow: '0 2px 18px rgba(0,0,0,0.8)',
        }}
      >
        {sub}
      </div>
    </div>
  );
};

/* ─── Rising embers ──────────────────────────────────────────── */
const Embers: React.FC<{count?: number; seed?: string; intensity?: number}> = ({count = 60, seed = 'e', intensity = 1}) => {
  const f = useCurrentFrame();
  const {height} = useVideoConfig();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {new Array(count).fill(0).map((_, i) => {
        const x0 = random(`${seed}x${i}`) * 1920;
        const speed = 0.8 + random(`${seed}s${i}`) * 2.2;
        const size = 1.5 + random(`${seed}z${i}`) * 4;
        const off = random(`${seed}o${i}`) * height;
        const y = height + 40 - ((f * speed + off) % (height + 80));
        const x = x0 + Math.sin((f + i * 37) / (40 + i)) * 26;
        const life = (height + 40 - y) / height;
        const tw = 0.55 + 0.45 * Math.sin(f / 6 + i);
        return (
          <div
            key={i}
            style={{
              position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%',
              background: i % 3 === 0 ? C.champagne : C.ember,
              boxShadow: `0 0 ${size * 4}px ${size}px rgba(255,140,50,0.55)`,
              opacity: Math.max(0, (1 - life) * tw * intensity),
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* ─── Logo: screen-blended so its black melts away ───────────── */
const Logo: React.FC<{width: number; sweep: number; opacity?: number; scale?: number; blur?: number}> = ({
  width, sweep, opacity = 1, scale = 1, blur = 0,
}) => {
  const h = (width * 1024) / 1536;
  return (
    <div style={{position: 'relative', width, height: h, opacity, transform: `scale(${scale})`, filter: `blur(${blur}px)`}}>
      <Img
        src={staticFile('logo.png')}
        style={{
          width: '100%', height: '100%', mixBlendMode: 'screen',
          WebkitMaskImage: 'radial-gradient(ellipse 50% 52% at 50% 50%, #000 62%, transparent 100%)',
          maskImage: 'radial-gradient(ellipse 50% 52% at 50% 50%, #000 62%, transparent 100%)',
        }}
      />
      {/* specular sweep */}
      <div
        style={{
          position: 'absolute', inset: 0, mixBlendMode: 'overlay',
          background: `linear-gradient(105deg, transparent ${sweep - 12}%, rgba(255,245,215,0.95) ${sweep}%, transparent ${sweep + 12}%)`,
          WebkitMaskImage: 'radial-gradient(ellipse 44% 46% at 50% 50%, #000 70%, transparent 100%)',
          maskImage: 'radial-gradient(ellipse 44% 46% at 50% 50%, #000 70%, transparent 100%)',
        }}
      />
    </div>
  );
};

/* ─── Intro: ember-lit logo reveal ───────────────────────────── */
const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const glow = interpolate(f, [0, 70], [0, 1], {...clamp, easing: ease});
  const logoIn = interpolate(f, [30, 110], [0, 1], {...clamp, easing: ease});
  const sweep = interpolate(f, [85, 145], [-20, 120], clamp);
  const tag = interpolate(f, [105, 145], [0, 1], {...clamp, easing: ease});
  const out = interpolate(f, [INTRO - 22, INTRO], [1, 0], clamp);
  return (
    <AbsoluteFill style={{background: C.obsidian}}>
      <AbsoluteFill
        style={{
          opacity: glow * out,
          background: `radial-gradient(ellipse 55% 60% at 50% 55%, ${C.burgundy} 0%, ${C.wine} 45%, ${C.obsidian} 80%)`,
        }}
      />
      <Embers count={70} seed="intro" intensity={glow * out} />
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: out}}>
        <Logo
          width={1100}
          sweep={sweep}
          opacity={logoIn}
          scale={interpolate(logoIn, [0, 1], [0.9, 1]) + interpolate(f, [110, INTRO], [0, 0.02], clamp)}
          blur={(1 - logoIn) * 18}
        />
        <div
          style={{
            position: 'absolute', bottom: 92, fontFamily: FR, fontStyle: 'italic', fontSize: 34,
            color: C.champagne, letterSpacing: 2, opacity: tag * 0.9, transform: `translateY(${(1 - tag) * 10}px)`,
          }}
        >
          Cuisine de caractère
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ─── End card ───────────────────────────────────────────────── */
const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const veil = interpolate(f, [0, 36], [0, 1], {...clamp, easing: ease});
  const logoIn = interpolate(f, [12, 72], [0, 1], {...clamp, easing: ease});
  const sweep = interpolate(f, [70, 130], [-20, 120], clamp);
  const cta = interpolate(f, [55, 95], [0, 1], {...clamp, easing: ease});
  const rule = interpolate(f, [70, 120], [0, 1], {...clamp, easing: ease});
  const info = interpolate(f, [85, 125], [0, 1], {...clamp, easing: ease});
  const addr = interpolate(f, [100, 140], [0, 1], {...clamp, easing: ease});
  const fade = interpolate(f, [END.dur - 30, END.dur], [1, 0], clamp);
  return (
    <AbsoluteFill style={{opacity: fade}}>
      <AbsoluteFill style={{filter: `blur(${veil * 16}px) brightness(${1 - veil * 0.6})`}}>
        <Freeze frame={497}>
          <BitePanel dur={498} muted />
        </Freeze>
      </AbsoluteFill>
      <AbsoluteFill
        style={{opacity: veil, background: `radial-gradient(ellipse 60% 65% at 50% 45%, ${C.burgundy}88 0%, ${C.obsidian}ee 85%)`}}
      />
      <Embers count={40} seed="end" intensity={veil * 0.8} />
      <AbsoluteFill style={{alignItems: 'center'}}>
        <div style={{position: 'absolute', top: 40}}>
          <Logo width={780} sweep={sweep} opacity={logoIn} scale={0.94 + logoIn * 0.06} blur={(1 - logoIn) * 14} />
        </div>
        <div style={{position: 'absolute', top: 560, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          <div
            style={{
              fontFamily: FR, fontWeight: 700, fontSize: 76, lineHeight: 1.1, letterSpacing: -0.5, opacity: cta,
              transform: `translateY(${(1 - cta) * 16}px)`,
              backgroundImage: `linear-gradient(175deg, #FFF4D6 0%, ${C.champagne} 35%, ${C.gold} 70%, #8A6420 100%)`,
              WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', paddingBottom: 6,
            }}
          >
            Commandez maintenant
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 18, margin: '30px 0 26px'}}>
            <div style={{width: 160 * rule, height: 1.5, background: `linear-gradient(90deg, transparent, ${C.gold})`}} />
            <div style={{width: 7, height: 7, transform: `rotate(45deg) scale(${rule})`, background: C.gold}} />
            <div style={{width: 160 * rule, height: 1.5, background: `linear-gradient(270deg, transparent, ${C.gold})`}} />
          </div>
          <div
            style={{
              fontFamily: FR, fontWeight: 700, fontSize: 64, letterSpacing: 4, lineHeight: 1,
              fontVariantNumeric: 'lining-nums',
              backgroundImage: `linear-gradient(175deg, #FFF4D6 0%, ${C.champagne} 40%, ${C.gold} 100%)`,
              WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
              opacity: info, transform: `translateY(${(1 - info) * 14}px)`,
            }}
          >
            {PHONE}
          </div>
          <div
            style={{
              fontFamily: FR, fontWeight: 500, fontSize: 28, lineHeight: 1.5, color: C.champagne, textAlign: 'center',
              marginTop: 22, opacity: addr * 0.92, transform: `translateY(${(1 - addr) * 12}px)`,
            }}
          >
            {ADDRESS[0]}
            <br />
            {ADDRESS[1]}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ─── Global finishing: scrim, vignette, grain, cut flashes ──── */
const Finish: React.FC = () => {
  const f = useCurrentFrame();
  // warm light-leak bloom across each cut
  const flash = Math.max(
    0,
    ...CUTS.map((c) => interpolate(f, [c - 6, c, c + 14], [0, 1, 0], clamp)),
  );
  const seed = Math.floor(f / 2) % 97;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 70% at 50% 45%, transparent 55%, rgba(5,3,4,0.78) 100%)'}} />
      <AbsoluteFill
        style={{
          opacity: flash * 0.75, mixBlendMode: 'screen',
          background: `radial-gradient(ellipse 70% 90% at ${20 + (f % 7) * 9}% 40%, ${C.ember} 0%, ${C.burgundy} 45%, transparent 75%)`,
        }}
      />
      <svg width="1920" height="1080" style={{position: 'absolute', opacity: 0.07, mixBlendMode: 'overlay'}}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

const Scrim: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `linear-gradient(0deg, ${C.obsidian}e6 0%, ${C.wine}66 30%, transparent 55%), linear-gradient(90deg, rgba(5,3,4,0.55) 0%, transparent 45%)`,
    }}
  />
);

/* ─── Soundtrack: source score, ducked under the bite ─────────── */
const Soundtrack: React.FC = () => {
  const bite = SHOTS[5];
  return (
    <Audio
      src={staticFile('burger.mp4')}
      volume={(f) =>
        interpolate(f, [0, 30], [0, 1], clamp) *
        interpolate(f, [bite.from - 20, bite.from + 10, bite.from + bite.dur - 10, bite.from + bite.dur + 20], [1, 0.35, 0.35, 1], clamp) *
        interpolate(f, [TOTAL - 90, TOTAL], [1, 0], clamp)
      }
    />
  );
};

export const DzFoodAd: React.FC = () => (
  <AbsoluteFill style={{background: C.obsidian}}>
    <Soundtrack />
    <Sequence durationInFrames={INTRO}>
      <Intro />
    </Sequence>
    {SHOTS.map((s, i) => (
      <Sequence key={i} from={s.from} durationInFrames={s.dur}>
        {s.src === 'bite' ? (
          <>
            <BitePanel dur={s.dur} />
            <Headline title={s.title} sub={s.sub} dur={s.dur} big left={880} bottom={330} />
          </>
        ) : (
          <>
            <Footage src="burger.mp4" start={s.start} dur={s.dur} />
            <Scrim />
            <Headline title={s.title} sub={s.sub} dur={s.dur} />
          </>
        )}
      </Sequence>
    ))}
    <Sequence from={END.from} durationInFrames={END.dur}>
      <EndCard />
    </Sequence>
    <Finish />
  </AbsoluteFill>
);
