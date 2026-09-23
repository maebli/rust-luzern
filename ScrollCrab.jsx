// ScrollCrab.jsx — Ferris hops out of the banner and walks the page as you scroll.
// Sprite sheet and numbers come from ferris-tower-3d/source/web_pack.py.
const FERRIS = {
  src: 'assets/ferris-sprites.webp',
  hopFrames: 24, walkFrames: 12, cols: 6, rows: 6, framePx: 384,
  anchor: [0.3851, 0.5757], // sprite centre in the banner, as a fraction of its size
  spriteScale: 1.0802,      // sprite width / banner width at hop frame 0
  strideFrac: 0.1204,       // body travel per half walk cycle / sprite width
};
const CONTENT_WIDTH = 960;

const ease = t => t * t * (3 - 2 * t);
const clamp01 = t => Math.min(1, Math.max(0, t));
const mod = (a, n) => ((a % n) + n) % n;

const ScrollCrab = () => {
  const ref = React.useRef(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    const img = new Image();
    img.onload = () => setReady(true);
    img.src = FERRIS.src;
  }, []);

  React.useEffect(() => {
    if (!ready) return;
    const el = ref.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;

    const lane = (vw, vh, size) => {
      const half = size * 0.32; // visible crab half-width inside the frame
      const gutter = (vw - CONTENT_WIDTH) / 2;
      if (gutter - 2 * half > 40) {
        return { y: vh * 0.55, x0: vw - gutter + half, x1: vw - half };
      }
      return { y: vh - size * 0.3, x0: half, x1: vw - half };
    };

    const frameAt = (i, x, y, size) => {
      const col = i % FERRIS.cols, row = Math.floor(i / FERRIS.cols);
      el.style.backgroundPosition = `${(col / (FERRIS.cols - 1)) * 100}% ${(row / (FERRIS.rows - 1)) * 100}%`;
      el.style.transform = `translate3d(${x - FERRIS.framePx / 2}px, ${y - FERRIS.framePx / 2}px, 0) scale(${size / FERRIS.framePx})`;
    };

    const update = () => {
      raf = 0;
      const banner = document.getElementById('ferris-banner');
      const r = banner && banner.getBoundingClientRect();
      if (!r || !r.width) { el.style.opacity = 0; return; }
      el.style.opacity = 1;

      const vw = window.innerWidth, vh = window.innerHeight;
      const home = { x: r.left + FERRIS.anchor[0] * r.width, y: r.top + FERRIS.anchor[1] * r.height, size: r.width * FERRIS.spriteScale };
      if (still.matches) return frameAt(0, home.x, home.y, home.size);

      const size = Math.min(170, Math.max(110, vw * 0.12));
      const L = lane(vw, vh, size);
      const span = Math.max(1, L.x1 - L.x0);
      const hopDist = Math.min(360, vh * 0.45);
      const scroll = window.scrollY;

      // Walking back and forth along the lane; the leg frame follows x, so feet stay planted
      // and walking left simply plays the cycle backwards.
      const d = Math.max(0, scroll - hopDist) * 0.5 + span / 2;
      const x = L.x0 + (mod(d, 2 * span) < span ? mod(d, span) : span - mod(d, span));
      const cycle = 2 * FERRIS.strideFrac * size;
      const walkFrame = FERRIS.hopFrames + Math.floor(mod(x / cycle, 1) * FERRIS.walkFrames);

      if (scroll >= hopDist) return frameAt(walkFrame, x, L.y, size);

      const t = scroll / hopDist, k = ease(clamp01(t));
      const hopFrame = Math.min(FERRIS.hopFrames - 1, Math.round(t * (FERRIS.hopFrames - 1)));
      frameAt(
        hopFrame,
        home.x + (x - home.x) * k,
        home.y + (L.y - home.y) * k - Math.sin(Math.PI * t) * vh * 0.12,
        home.size + (size - home.size) * k,
      );
    };

    const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    still.addEventListener('change', schedule);
    const banner = document.getElementById('ferris-banner');
    banner && banner.addEventListener('load', schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      still.removeEventListener('change', schedule);
      banner && banner.removeEventListener('load', schedule);
    };
  }, [ready]);

  if (!ready) return null;
  return (
    <div ref={ref} aria-hidden="true" style={{
      position: 'fixed', top: 0, left: 0, zIndex: 50, pointerEvents: 'none',
      width: FERRIS.framePx, height: FERRIS.framePx, transformOrigin: 'center',
      backgroundImage: `url(${FERRIS.src})`, backgroundRepeat: 'no-repeat',
      backgroundSize: `${FERRIS.cols * 100}% ${FERRIS.rows * 100}%`,
      opacity: 0, willChange: 'transform',
    }} />
  );
};
window.ScrollCrab = ScrollCrab;
