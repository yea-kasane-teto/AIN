// A torus sampled in bands. Vary the cross-section along the orbit so the
// points alternate between broad fans and narrow, brighter folds.
export function mountOrbit(hero) {
  const canvas = hero.querySelector('canvas');
  const context = canvas.getContext('2d');
  const toggle = hero.querySelector('.motion-toggle');
  if (!context) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const styles = getComputedStyle(hero);
  const colors = ['blue', 'aqua', 'mint', 'gold', 'coral', 'rose', 'iris']
    .map(name => styles.getPropertyValue('--orbit-' + name).trim());
  const turn = Math.PI * 2;
  const pointer = { x: 0, y: 0, active: false };
  let width = 0, height = 0;
  let points = [];
  let paused = motion.matches;
  let inView = false;
  let frame = 0;
  let time = 0;
  let last = 0;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const count = Math.round(Math.min(3200, (width + height) * 1.18));
    // Keep the composition stable on resize, including mobile browser chrome changes.
    let seed = 2467;
    function random() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    points = Array.from({ length: count }, (_, index) => {
      const angle = turn * index / count;
      const band = random() * turn;
      const scatter = random() ** 5;
      const color = Math.floor((angle / turn * colors.length + 1.3 + random() * 1.8) % colors.length);
      return {
        angle, band, color: colors[color],
        spread: .7 + random() * .34 + scatter * 1.35,
        radius: (.85 + 5.65 * random() ** 2.6) * (1 - .52 * scatter),
        alpha: (.55 + random() * .45) * (1 - .55 * scatter),
      };
    });
    draw();
  }

  function draw() {
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);
    const portrait = width < height * .95;
    const rx = portrait ? width * .51 : Math.min(width * .36, height * .69);
    const ry = Math.min(height * .365, portrait ? width * .72 : width * .34);
    const size = Math.max(.6, Math.min(1.25, (rx + ry) / 740));
    for (const point of points) {
      const angle = point.angle + time * .032;
      const phase = point.band + time * .18;
      const fold = Math.sin(angle * 3 - time * .24);
      const depth = Math.sin(phase);
      const radius = 1 + .064 * fold + point.spread * (.16 * Math.cos(phase) + .105 * depth * fold);
      let x = width / 2 + rx * radius * Math.cos(angle);
      let y = height * .48 + ry * (radius * Math.sin(angle) + .10 * Math.sin(2 * angle + time * .13)
        - .11 * Math.cos(angle) + depth * .065);
      if (pointer.active && !paused) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const force = Math.max(0, 1 - Math.hypot(dx, dy) / (135 * size));
        x += dx * force ** 2 * 2;
        y += dy * force ** 2 * 2;
      }
      // Keep the title and start link clear when the field rotates.
      const inner = Math.hypot((x - width / 2) / rx, (y - height * .48) / ry);
      if (inner < .62) continue;
      context.globalAlpha = point.alpha * (.86 + .14 * depth) * Math.min(1, (inner - .62) * 7);
      context.fillStyle = point.color;
      context.beginPath();
      context.arc(x, y, point.radius * size * (1 + depth * .17), 0, turn);
      context.fill();
    }
  }

  function animate(now) {
    if (now - last >= 1000 / 30 - 1) {
      time += Math.min(now - last, 60) / 1000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    cancelAnimationFrame(frame);
    toggle.setAttribute('aria-label', paused ? '애니메이션 재생' : '애니메이션 일시정지');
    toggle.dataset.paused = paused;
    if (inView && !document.hidden && !paused) frame = requestAnimationFrame(animate);
  }

  hero.addEventListener('pointermove', event => {
    const bounds = canvas.getBoundingClientRect();
    pointer.x = event.clientX - bounds.left;
    pointer.y = event.clientY - bounds.top;
    pointer.active = true;
  });
  hero.addEventListener('pointerleave', () => { pointer.active = false; });
  toggle.hidden = false;
  toggle.addEventListener('click', () => { paused = !paused; sync(); });
  motion.addEventListener('change', () => { paused = motion.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); }).observe(hero);
  new ResizeObserver(resize).observe(canvas);
  sync();
}
