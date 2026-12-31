import { createBoundaryScene } from './boundary-scene.js';
import { createDigitScene } from './digit-scene.js';
import { createFilterScene } from './filter-scene.js';
import { createRandom } from './network-math.js';

const makers = [createDigitScene, createBoundaryScene, createFilterScene];
const fading = .6;

// Plays one AI simulation at a time behind the title, starting with a random one.
export function mountHeroScene(hero) {
  const canvas = hero.querySelector('canvas');
  const context = canvas.getContext('2d');
  const toggle = hero.querySelector('.motion-toggle');
  const title = hero.querySelector('[data-scene-title]');
  const status = hero.querySelector('[data-scene-status]');
  if (!context) return;

  const styles = getComputedStyle(hero);
  const token = (name) => styles.getPropertyValue(name).trim();
  const color = { light: token('--light'), night: token('--night') };
  for (const name of ['blue', 'aqua', 'mint', 'gold', 'coral']) color[name] = token('--orbit-' + name);
  const stage = {
    context, color, clearTitle,
    font: getComputedStyle(document.body).fontFamily,
    random: createRandom(Math.floor(Math.random() * 1e9)),
    width: 0, height: 0, unit: 1, portrait: false,
  };
  const scenes = [];
  let current = Math.floor(Math.random() * makers.length);
  let scene;
  let paused = false, inView = false, frame = 0, last = 0;
  let stay = 0, leaving = 0;

  function show(index) {
    current = index;
    scene = scenes[index] ??= makers[index](stage);
    scene.reset();
    if (stage.width) scene.resize();
    stay = 0;
    leaving = 0;
    title.textContent = scene.title;
    status.textContent = scene.status();
  }

  function resize() {
    const width = stage.width = canvas.clientWidth;
    const height = stage.height = canvas.clientHeight;
    if (!width || !height) return;
    // Limit fill cost on large HiDPI displays without changing the CSS layout.
    const scale = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(3_000_000 / (width * height)));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    stage.portrait = width < 760 || width < height * .95;
    stage.unit = Math.max(.62, Math.min(1.25, stage.portrait ? width / 560 : Math.min(width / 1440, height / 760)));
    scene.resize();
    draw();
  }

  // Dim whatever is behind the title without hiding that both sides connect.
  function clearTitle() {
    const { width, height, portrait } = stage;
    const radiusX = portrait ? width * .62 : Math.min(width * .27, 470);
    const radiusY = portrait ? height * .23 : Math.min(height * .36, 290);
    context.save();
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'destination-out';
    context.translate(width / 2, height * (portrait ? .495 : .48));
    context.scale(radiusX, radiusY);
    const fade = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(0, 'rgb(0 0 0 / .93)');
    fade.addColorStop(.62, 'rgb(0 0 0 / .88)');
    fade.addColorStop(1, 'rgb(0 0 0 / 0)');
    context.fillStyle = fade;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }

  function draw() {
    if (!stage.width || !stage.height) return;
    context.clearRect(0, 0, stage.width, stage.height);
    scene.draw();
    canvas.style.opacity = leaving ? Math.max(0, 1 - leaving / fading) : Math.min(1, .2 + stay / fading);
  }

  function advance(seconds) {
    stay += seconds;
    if (leaving) {
      leaving += seconds;
      // Any scene but the one that just played.
      if (leaving > fading) show((current + 1 + Math.floor(Math.random() * (makers.length - 1))) % makers.length);
      return;
    }
    if (scene.advance(seconds)) leaving = seconds;
    const text = scene.status();
    if (text !== status.textContent) status.textContent = text;
  }

  function animate(now) {
    if (now - last >= 1000 / (scene.frameRate ?? 30) - 1) {
      advance(Math.min(now - last, 100) / 1000);
      last = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    cancelAnimationFrame(frame);
    toggle.setAttribute('aria-label', paused ? '애니메이션 재생' : '애니메이션 일시정지');
    toggle.dataset.paused = paused;
    if (inView && !document.hidden && !paused) {
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  // The scenes play right away for every visitor; the button always stops them.
  show(current);
  toggle.hidden = false;
  toggle.addEventListener('click', () => { paused = !paused; sync(); });
  document.addEventListener('visibilitychange', sync);
  // Stop painting once the title leaves the viewport during a panel transition.
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(hero.querySelector('.home-copy'));
  new ResizeObserver(resize).observe(canvas);
  document.fonts?.ready.then(draw);
  sync();
}
