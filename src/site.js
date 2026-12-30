import { areas, areaById, areaLessons, areaLink, hasAnchor, lessonById, lessonLink, lessons } from './data/curriculum.js';
import { areaIcon } from './components/learningTheme.js';
import { areaProgress, getProgress, observeProgress, storageNotice } from './learning/progress.js';
import { teamSection } from './components/team.js';
import { mountHeroScene } from './components/hero/hero-scene.js';
import { mountHomeExperiment } from './learning/home-experiment.js';
import { mountLesson } from './learning/lesson.js';
import { mountSearch } from './learning/search.js';

const page = document.body.dataset.page;
const header = document.querySelector('[data-site-header]');
const main = document.querySelector('#main-content');

function siteNav() {
  header.innerHTML = `
    <a class="skip-link" href="#main-content">본문으로 건너뛰기</a>
    <div class="top-inner">
      <a class="ain-brand" href="./" aria-label="AIN 홈"${page === 'home' ? ' aria-current="page"' : ''}>
        <img src="./assets/ain-logo.png" alt="AIN" width="64" height="36">
      </a>
      <nav class="global-links" aria-label="전체 메뉴">
        <a href="./roadmap.html"${page === 'roadmap' ? ' aria-current="page"' : ''}>학습 로드맵</a>
        <a href="./search.html"${page === 'search' ? ' aria-current="page"' : ''}><span class="search-icon" aria-hidden="true"></span>검색</a>
      </nav>
    </div>`;
}

function progressText() {
  return `<p class="muted storage-info">학습 기록은 이 브라우저에 저장돼요.</p>
    <p data-storage-message class="storage-message" role="status" hidden></p>`;
}

function drawNotice() {
  const target = document.querySelector('[data-storage-message]');
  if (!target) return;
  target.textContent = storageNotice();
  target.hidden = !target.textContent;
}

function mountHome() {
  const firstLesson = lessons[0];
  const publicAreas = areas.filter((area) => areaLessons(area.id).length);
  main.innerHTML = `
    <section class="home-hero" id="home" aria-labelledby="home-title">
      <canvas class="hero-scene" aria-hidden="true"></canvas>
      <div class="home-copy">
        <h1 id="home-title">AI에 들어가다</h1>
        <p>데이터와 그래프로 만나는 인공지능의 원리</p>
        <a class="ain-button ts-button" data-home-action href="${lessonLink(firstLesson)}">처음 시작하기</a>
      </div>
      <a class="jump-lab" href="#lab" aria-label="학습률 실험으로 이동"></a>
      <p class="scene-caption"><span data-scene-title></span><span data-scene-status aria-hidden="true"></span></p>
      <button class="motion-toggle" type="button" hidden></button>
    </section>
    <section class="mini-lab" id="lab" data-home-experiment aria-labelledby="home-lab-title"></section>
    <section class="home-progress" aria-labelledby="home-progress-title">
      <div>
        <h2 id="home-progress-title">나의 학습 진도</h2>
        <p data-home-location hidden></p>
        ${progressText()}
      </div>
      <div class="home-progress-meter">
        <p><strong data-complete-count>0</strong> / ${lessons.length}차시 완료</p>
        <progress max="${lessons.length}" value="0" aria-label="전체 차시 완료 수"></progress>
      </div>
    </section>
    <section class="home-areas" id="roadmap" aria-labelledby="areas-title">
      <header class="home-areas-heading">
        <h2 id="areas-title">무엇을 배우나요?</h2>
        <a href="./roadmap.html" class="text-link">전체 로드맵 보기</a>
      </header>
      <ol class="home-area-list">
        ${publicAreas.map((area) => `<li><a href="${areaLink(area.id)}">
          <span class="unit-icon">${areaIcon(area)}</span>
          <strong>${area.title}</strong>
          <p>${area.description}</p>
          <span class="area-lesson-count">${areaLessons(area.id).length}개 차시</span>
        </a></li>`).join('')}
      </ol>
    </section>
    ${teamSection()}`;

  mountHeroScene(main.querySelector('.home-hero'));
  mountHomeExperiment(main.querySelector('[data-home-experiment]'), lessonLink(firstLesson, 'experiment'));
  const action = main.querySelector('[data-home-action]');
  const lastLocation = main.querySelector('[data-home-location]');
  const count = main.querySelector('[data-complete-count]');
  const progress = main.querySelector('progress');

  function refresh() {
    const state = getProgress();
    const last = lessonById(state.last?.lessonId);
    const anchor = last && hasAnchor(last, state.last.anchor) ? state.last.anchor : '';
    const done = lessons.filter(({ id }) => state.lessons[id]?.complete === true).length;

    action.href = last ? lessonLink(last, anchor) : state.last ? './roadmap.html' : lessonLink(firstLesson);
    action.textContent = last ? '이어서 학습하기' : state.last ? '공개 차시 찾아보기' : '처음 시작하기';
    lastLocation.hidden = !state.last;
    if (last) {
      const note = state.last.anchor && !anchor ? ' (차시 시작에서 이어가요.)' : '';
      lastLocation.textContent = `마지막 차시 / ${areaById(last.areaId).title} / ${last.title}${note}`;
    } else {
      lastLocation.textContent = state.last ? '지난 차시를 찾을 수 없어요. 로드맵에서 차시를 골라 주세요.' : '';
    }
    count.textContent = done;
    progress.value = done;
  }

  refresh();
  observeProgress(refresh);
  if (['#roadmap', '#lab', '#team'].includes(location.hash)) main.querySelector(location.hash).scrollIntoView();
}

function roadmapArea(area, list) {
  const minutes = list.reduce((sum, lesson) => sum + lesson.minutes, 0);
  return `
    <details class="roadmap-area" id="area-${area.id}" data-area-id="${area.id}">
      <summary class="roadmap-summary">
        <span class="unit-icon">${areaIcon(area)}</span>
        <span class="roadmap-title"><strong>${area.title}</strong><span>${area.description}</span></span>
        <span class="roadmap-area-meta"><span data-area-progress></span><span class="status-chip" data-area-status></span></span>
        <span class="roadmap-chevron" aria-hidden="true"></span>
      </summary>
      <div class="roadmap-area-content">
        <dl class="area-facts">
          <div><dt>선수 지식</dt><dd>${area.prerequisite}</dd></div>
          <div><dt>학습 결과</dt><dd>${area.outcome}</dd></div>
          <div><dt>예상 시간</dt><dd>약 ${minutes}분</dd></div>
        </dl>
        <p class="muted" data-legacy-note hidden>이전 영역 완료 기록이 있어요.</p>
        <ol class="area-lessons" aria-label="${area.title} 차시">
          ${list.map((lesson, index) => `<li><a href="${lessonLink(lesson)}">
            <span class="lesson-card-number">${index + 1}차시</span>
            <span class="lesson-card-title"><strong>${lesson.title}</strong><span>${lesson.goal}</span></span>
            <span class="lesson-card-meta"><span data-lesson-state="${lesson.id}"></span><span>약 ${lesson.minutes}분</span></span>
          </a></li>`).join('')}
        </ol>
      </div>
    </details>`;
}

function mountRoadmap() {
  const areaRows = areas.map((area) => [area, areaLessons(area.id)]);
  main.innerHTML = `
    <header class="page-heading roadmap-heading">
      <h1>AI 학습 로드맵</h1>
      <p class="lead">배우고 싶은 영역을 열어 차시를 골라 보세요.</p>
      ${progressText()}
    </header>
    <div class="roadmap-list">${areaRows.filter(([, list]) => list.length).map(([area, list]) => roadmapArea(area, list)).join('')}</div>
    <section class="roadmap-upcoming" aria-labelledby="upcoming-title">
      <h2 id="upcoming-title">준비 중인 영역</h2>
      ${areaRows.filter(([, list]) => !list.length).map(([area]) => `
        <article class="roadmap-area pending" id="area-${area.id}">
          <h3>${area.title}</h3><p>${area.description}</p>
        </article>`).join('')}
    </section>`;

  const panels = [...main.querySelectorAll('details[data-area-id]')];
  function refresh() {
    panels.forEach((panel) => {
      const state = areaProgress(panel.dataset.areaId);
      const status = panel.querySelector('[data-area-status]');
      status.dataset.status = state.status;
      status.textContent = state.status;
      panel.querySelector('[data-area-progress]').textContent = `${state.done} / ${state.total}차시 완료`;
      panel.querySelector('[data-legacy-note]').hidden = !state.legacy;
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
if (page === 'lesson') await mountLesson(progressText);
if (page === 'search') mountSearch(document.querySelector('#search-content'));
observeProgress(drawNotice);
drawNotice();
