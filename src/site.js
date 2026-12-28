import { areas, areaById, areaLessons, areaLink, hasAnchor, lessonById, lessonLink, lessons } from './data/curriculum.js';
import { areaIcon } from './components/learningTheme.js';
import { areaProgress, getProgress, observeProgress, storageNotice } from './learning/progress.js';
import { mountLesson } from './learning/lesson.js';
import { mountSearch } from './learning/search.js';
import { mountHeroCarousel } from './modules/heroCarousel.js';

const page = document.body.dataset.page;
const header = document.querySelector('[data-site-header]');
const main = document.querySelector('#main-content');

function siteNav() {
  const links = [
    ['home', './', '홈', '⌂'],
    ['roadmap', './roadmap.html', '학습 로드맵', '↗'],
    ['search', './search.html', '전체 검색', '⌕'],
    ['about', './about.html', '사이트 소개', 'ⓘ'],
  ];
  const navLinks = links.map(([key, href, label, icon]) => {
    const active = key === page || (page === 'lesson' && key === 'roadmap');
    const current = key === page ? ' aria-current="page"' : '';
    return `<a class="side-link${active ? ' is-active' : ''}" href="${href}" aria-label="${label}" title="${label}"${current}><span class="side-icon" aria-hidden="true">${icon}</span><span>${label}</span></a>`;
  }).join('');
  const label = links.find(([key]) => key === page)?.[2] || areaById(document.body.dataset.area)?.title;
  const brand = `<a class="brand" href="./" aria-label="AIN 홈"><img src="./assets/ain-logo.png" alt="" width="80" height="52"><span class="brand-copy"><strong>AIN</strong><small>AI에 들어가다</small></span></a>`;

  header.insertAdjacentHTML('beforebegin', `
    <aside class="sidebar" id="site-sidebar">
      <div class="sidebar-header">${brand}
        <button type="button" class="sidebar-toggle-button" aria-label="사이드바 접기" aria-expanded="true" aria-controls="site-menu"><span class="side-icon" aria-hidden="true">‹</span></button>
      </div>
      <nav id="site-menu" aria-label="전체 메뉴">${navLinks}</nav>
    </aside>`);
  header.innerHTML = `
    <a class="skip-link" href="#main-content">본문으로 건너뛰기</a>
    <div class="top-inner">
      <div class="top-path"><a href="./">AIN</a><span aria-hidden="true">/</span><strong>${label}</strong></div>
      <a class="top-mobile-brand" href="./" aria-label="AIN 홈"><img src="./assets/ain-logo.png" alt="" width="39" height="32"><strong>AIN</strong></a>
      <form class="top-search" action="./search.html" role="search" aria-label="전체 학습 검색">
        <input type="search" name="q" aria-label="전체 학습 검색어" placeholder="무엇을 배우고 싶나요?" required>
        <button type="submit" aria-label="검색">⌕</button>
      </form>
      <details class="mobile-menu"><summary aria-label="전체 메뉴"><span aria-hidden="true">☰</span><span>메뉴</span></summary><nav aria-label="전체 메뉴">${navLinks}</nav></details>
    </div>`;

  document.body.classList.add('site-ready');
  const toggle = document.querySelector('.sidebar-toggle-button');
  toggle.addEventListener('click', () => {
    const collapsed = document.body.classList.toggle('sidebar-collapsed');
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.setAttribute('aria-label', collapsed ? '사이드바 펼치기' : '사이드바 접기');
    toggle.firstElementChild.textContent = collapsed ? '›' : '‹';
  });
  const mobileMenu = header.querySelector('.mobile-menu');
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileMenu.open) {
      mobileMenu.open = false;
      mobileMenu.querySelector('summary').focus();
    }
  });
}

function progressText() {
  return `<p class="muted">학습 기록은 이 브라우저에 저장돼요. 다른 브라우저나 기기와 자동으로 동기화되지 않아요.</p>
    <p data-storage-message class="storage-message" role="status" hidden></p>`;
}

function drawNotice() {
  const target = document.querySelector('[data-storage-message]');
  if (!target) return;
  target.textContent = storageNotice();
  target.hidden = !target.textContent;
}

function homeCards() {
  return areas.map((area) => {
    const available = areaLessons(area.id).length;
    const content = `
      <span class="unit-icon">${areaIcon(area)}</span>
      <div class="unit-content"><h3>${area.title}</h3><p class="unit-description">${area.description}</p>
      <span class="area-card-meta">${available ? available + '개 차시 보기 →' : '준비 중'}</span></div>`;
    return available ? `<a class="unit-card hero-theme-${area.id}" href="${areaLink(area.id)}">${content}</a>` :
      `<article class="unit-card pending">${content}</article>`;
  }).join('');
}

function mountHome() {
  main.innerHTML = `
    <h1 class="visually-hidden" id="home">AIN 홈</h1>
    <section class="hero" aria-label="학습 영역 둘러보기" aria-roledescription="캐러셀">
      <div class="hero-stage">
        <div class="hero-slides"></div>
        <div class="hero-side-controls">
          <button class="hero-arrow hero-previous" type="button" aria-label="이전 학습 영역">‹</button>
          <button class="hero-arrow hero-next" type="button" aria-label="다음 학습 영역">›</button>
        </div>
      </div>
      <div class="hero-carousel-controls">
        <div class="hero-pagination" role="group" aria-label="학습 영역 선택"></div>
        <span class="hero-slide-count" aria-hidden="true"></span>
      </div>
      <p class="visually-hidden" role="status" data-hero-status></p>
    </section>
    <section class="home-progress" aria-labelledby="home-progress-title">
      <div data-home-summary></div>
      <a class="ain-button" data-home-action href="${lessonLink(lessons[0])}">처음 시작하기</a>
      <div class="home-storage">${progressText()}</div>
    </section>
    <section class="home-areas" id="roadmap" aria-labelledby="areas-title">
      <header class="home-areas-heading">
        <div><h2 id="areas-title">AI 학습 로드맵</h2><p class="muted">학습 영역을 고르고 원하는 차시부터 시작해 보세요.</p></div>
        <a href="./roadmap.html" class="ain-button secondary">전체 로드맵 ↗</a>
      </header>
      <div class="area-grid">${homeCards()}</div>
    </section>`;

  mountHeroCarousel(main.querySelector('.hero'), areas.filter((area) => areaLessons(area.id).length));
  const summary = main.querySelector('[data-home-summary]');
  const action = main.querySelector('[data-home-action]');

  function refresh() {
    const state = getProgress();
    const last = lessonById(state.last?.lessonId);
    const anchor = last && hasAnchor(last, state.last.anchor) ? state.last.anchor : '';
    const done = lessons.filter(({ id }) => state.lessons[id]?.complete === true).length;
    action.href = last ? lessonLink(last, anchor) : state.last ? './roadmap.html' : lessonLink(lessons[0]);
    action.textContent = last ? '이어서 학습하기' : state.last ? '공개 차시 찾아보기' : '처음 시작하기';
    summary.innerHTML = `
      <h2 id="home-progress-title">${last ? '마지막으로 학습한 차시' : '나의 학습 진행도'}</h2>
      ${last ? `<p>${areaById(last.areaId).title} · <strong>${last.title}</strong></p>` : ''}
      ${state.last && !last ? '<p>지난 차시를 찾을 수 없어요. 로드맵에서 공개 차시를 골라 주세요.</p>' : ''}
      ${last && state.last.anchor && !anchor ? '<p>지난 소주제가 이동했어요. 차시 시작으로 안내할게요.</p>' : ''}
      <div class="home-progress-meter">
        <progress max="${lessons.length}" value="${done}" aria-label="전체 차시 완료 수"></progress>
        <span><strong>${done} / ${lessons.length}</strong> 차시 완료</span>
      </div>`;
  }
  refresh();
  observeProgress(refresh);
  if (location.hash === '#roadmap') document.querySelector('.home-areas').scrollIntoView();
}

function roadmapArea(area) {
  const list = areaLessons(area.id);
  const details = list.length > 0;
  const summary = `<span class="unit-icon">${areaIcon(area)}</span>
    <span class="roadmap-title"><strong>${area.title}</strong><span>${area.description}</span></span>
    <span class="roadmap-area-meta">
      <span class="status-chip" data-area-status>${details ? '' : '준비 중'}</span>
      ${details ? `<span class="roadmap-area-count">${list.length}개 차시</span>` : ''}
    </span>`;
  if (!details) return `<article class="roadmap-area pending" id="area-${area.id}"><div class="roadmap-summary">${summary}</div></article>`;
  const minutes = list.reduce((sum, lesson) => sum + lesson.minutes, 0);
  return `<details class="roadmap-area hero-theme-${area.id}" id="area-${area.id}" data-area-id="${area.id}">
    <summary class="roadmap-summary">${summary}<span class="roadmap-chevron" aria-hidden="true"></span></summary>
    <div class="roadmap-area-content">
      <dl class="area-facts">
        <div><dt>선수 지식</dt><dd>${area.prerequisite}</dd></div>
        <div><dt>학습 결과</dt><dd>${area.outcome}</dd></div>
        <div><dt>예상 시간</dt><dd>약 ${minutes}분 (추정)</dd></div>
        <div><dt>진행</dt><dd data-area-progress></dd></div>
      </dl>
      <ol class="area-lessons" aria-label="${area.title} 차시">
        ${list.map((lesson, index) => `<li><a href="${lessonLink(lesson)}">
          <span class="lesson-card-number">${index + 1}차시</span>
          <span class="lesson-card-title"><strong>${lesson.title}</strong><span>${lesson.goal}</span></span>
          <span class="lesson-card-meta"><span data-lesson-state="${lesson.id}"></span><span>약 ${lesson.minutes}분</span></span>
          <span class="lesson-card-arrow" aria-hidden="true">→</span>
        </a></li>`).join('')}
      </ol>
    </div>
  </details>`;
}

function mountRoadmap() {
  main.innerHTML = `
    <header class="page-heading roadmap-heading">
      <h1>AI 학습 로드맵</h1>
      <p class="lead">학습 영역을 누르면 차시 목록이 펼쳐져요.</p>
      <p class="muted">AI 기초, 필수 수학, 머신러닝, 딥러닝 순서로 이어가거나 필요한 공개 차시부터 시작할 수 있어요.</p>
      ${progressText()}
    </header>
    <div class="roadmap-list">${areas.map(roadmapArea).join('')}</div>`;

  const panels = [...main.querySelectorAll('details[data-area-id]')];
  function refresh() {
    panels.forEach((panel) => {
      const state = areaProgress(panel.dataset.areaId);
      const status = panel.querySelector('[data-area-status]');
      status.dataset.status = state.status;
      status.textContent = state.status;
      panel.querySelector('[data-area-progress]').textContent =
        `${state.done} / ${state.total} 차시 완료${state.legacy ? ' · 이전 영역 완료 기록 있음' : ''}`;
    });
    const record = getProgress().lessons;
    main.querySelectorAll('[data-lesson-state]').forEach((status) => {
      status.textContent = record[status.dataset.lessonState]?.complete === true ? '완료' : '';
    });
  }

  function revealFromHash(open = true) {
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.classList.contains('roadmap-area')) return;
    if (open && target instanceof HTMLDetailsElement) target.open = true;
    target.scrollIntoView();
  }

  const remembered = history.state?.roadmapAreas;
  if (Array.isArray(remembered)) panels.forEach((panel) => { panel.open = remembered.includes(panel.dataset.areaId); });
  revealFromHash(!Array.isArray(remembered));
  panels.forEach((panel) => panel.addEventListener('toggle', () => {
    const roadmapAreas = panels.filter((item) => item.open).map((item) => item.dataset.areaId);
    history.replaceState({ ...history.state, roadmapAreas }, '');
  }));
  window.addEventListener('hashchange', () => revealFromHash());
  refresh();
  observeProgress(refresh);
}

siteNav();
if (page === 'home') mountHome();
if (page === 'roadmap') mountRoadmap();
if (page === 'lesson') mountLesson(progressText);
if (page === 'search') mountSearch(document.querySelector('#search-content'));
observeProgress(drawNotice);
drawNotice();
