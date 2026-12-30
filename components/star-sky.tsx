// The night sky behind the top of the home page: many small twinkling stars, a few bright stars with a cross of light,
// a soft violet nebula and an occasional shooting star. Drawn in code (no picture file).
// The star positions come from a fixed seed, so the server and the browser draw the same sky.
// All motion stops with reduced motion (see app/globals.css).

// A small seeded random number generator (mulberry32): the same numbers every time.
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = seeded(2026);
const STARS = Array.from({ length: 150 }, () => {
  const big = rnd() > 0.86;
  return {
    x: rnd() * 100,
    y: rnd() * 100,
    size: big ? 1.8 + rnd() * 1.4 : 0.8 + rnd() * 1.1,
    opacity: 0.35 + rnd() * 0.6,
    duration: 2.4 + rnd() * 4.5,
    delay: rnd() * 6,
  };
});

const BRIGHT = [
  { x: 14, y: 18, delay: 0 },
  { x: 31, y: 58, delay: 1.6 },
  { x: 47, y: 9, delay: 3.1 },
  { x: 69, y: 26, delay: 0.8 },
  { x: 84, y: 12, delay: 2.4 },
  { x: 91, y: 52, delay: 4 },
  { x: 6, y: 64, delay: 2.9 },
];

export function StarSky() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-28 h-[860px] overflow-hidden">
      {/* The deep night colour, a little lighter at the top */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_70%_at_50%_0%,#161b38_0%,#0b0d1c_45%,#060606_82%)]" />
      {/* A soft nebula */}
      <div className="absolute top-24 left-[6%] h-72 w-[28rem] rounded-full bg-indigo-600/20 blur-3xl" />
      <div className="absolute top-52 right-[4%] h-64 w-[24rem] rounded-full bg-violet-500/15 blur-3xl" />
      <div className="absolute top-10 left-1/2 h-48 w-[36rem] -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl" />

      {/* The stars, fading out towards the bottom */}
      <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_55%,transparent_92%)]">
        {STARS.map((s, i) => (
          <span
            key={i}
            className="star"
            style={
              {
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: `${s.size}px`,
                height: `${s.size}px`,
                "--o": s.opacity,
                "--d": `${s.duration}s`,
                "--delay": `${s.delay}s`,
              } as React.CSSProperties
            }
          />
        ))}
        {BRIGHT.map((b, i) => (
          <span key={i} className="bright-star" style={{ left: `${b.x}%`, top: `${b.y}%`, animationDelay: `${b.delay}s` }} />
        ))}
        <span className="shooting-star" style={{ left: "78%", top: "8%" }} />
        <span className="shooting-star" style={{ left: "46%", top: "4%", animationDelay: "5.5s" }} />
      </div>
    </div>
  );
}
