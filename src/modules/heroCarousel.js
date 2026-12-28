import { areaLessons, areaLink } from '../data/curriculum.js';
import { learningArtwork } from '../components/learningTheme.js';

export function mountHeroCarousel(carousel, areas) {
  const slides = carousel.querySelector('.hero-slides');
  const pagination = carousel.querySelector('.hero-pagination');
  const count = carousel.querySelector('.hero-slide-count');
  const status = carousel.querySelector('[data-hero-status]');

  slides.innerHTML = areas.map((area, index) => `
    <article class="hero-slide hero-theme-${area.id}" id="home-slide-${area.id}" role="group"
      aria-roledescription="슬라이드" aria-label="${index + 1} / ${areas.length}: ${area.title}"
      aria-hidden="${index !== 0}"${index ? ' inert' : ''}>
      <div class="hero-copy">
        <p class="hero-area-label">AIN 학습 영역</p>
        <h2 class="hero-title">${area.title}</h2>
        <p class="hero-description">${area.description}</p>
        <a class="primary-button" href="${areaLink(area.id)}">${area.title} 차시 보기 <span aria-hidden="true">↗</span></a>
        <p class="hero-footnote">${areaLessons(area.id).length}개 공개 차시</p>
      </div>
      ${learningArtwork(area)}
    </article>`).join('');

  pagination.innerHTML = areas.map((area) =>
    `<button type="button" class="hero-dot" aria-label="${area.title} 보기" aria-controls="home-slide-${area.id}"></button>`
  ).join('');

  const panels = [...slides.children];
  const dots = [...pagination.children];
  let current = 0;

  function show(index) {
    current = (index + areas.length) % areas.length;
    panels.forEach((panel, position) => {
      const active = position === current;
      panel.setAttribute('aria-hidden', String(!active));
      panel.inert = !active;
      if (active) dots[position].setAttribute('aria-current', 'true');
      else dots[position].removeAttribute('aria-current');
    });
    count.textContent = (current + 1) + ' / ' + areas.length;
    status.textContent = areas[current].title + ' 영역';
  }

  dots.forEach((dot, index) => dot.addEventListener('click', () => show(index)));
  carousel.querySelector('.hero-previous').addEventListener('click', () => show(current - 1));
  carousel.querySelector('.hero-next').addEventListener('click', () => show(current + 1));
  show(0);
}
