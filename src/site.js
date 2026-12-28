import { areas, areaById, areaLessons, areaLink, hasAnchor, lessonById, lessonLink, lessons } from './data/curriculum.js';
import { areaProgress, getProgress, observeProgress, storageNotice } from './learning/progress.js';
import { mountLesson } from './learning/lesson.js';
import { mountSearch } from './learning/search.js';

const page = document.body.dataset.page;
const shell = document.querySelector('[data-site-header]');
const first = lessons[0];

function siteNav() {
  const link = (href, title, active) => `<a href="${href}"${active ? ' aria-current="page"' : ''}>${title}</a>`;
  const links = [
    link('./index.html', '홈', page === 'home'),
    link('./roadmap.html', '학습 로드맵', page === 'roadmap'),
    link('./search.html', '전체 검색', page === 'search'),
    link('./about.html', '사이트 소개', page === 'about'),
  ].join('');
  shell.innerHTML = `
    <a class="skip-link" href="#main-content">본문으로 건너뛰기</a>
    <div class="top-inner">
      <a class="ain-brand" href="./index.html" aria-label="AIN 홈"><img src="./assets/ain-logo.png" alt="" width="37" height="32"><span>AIN</span></a>
      <nav class="global-links" aria-label="전체 메뉴">${links}</nav>
      <details class="mobile-menu"><summary>메뉴</summary><nav aria-label="전체 메뉴">${links}</nav></details>
    </div>`;
  document.addEventListener('keydown', (event) => {
    const menu = shell.querySelector('.mobile-menu');
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
}

function progressText() {
  return `<p class="muted">학습 기록은 이 브라우저에 저장돼요. 다른 브라우저나 기기와 자동으로 동기화되지 않아요.</p>
    <p data-storage-message class="storage-message" role="status" hidden></p>`;
}

function drawNotice() {
  const element = document.querySelector('[data-storage-message]');
  if (!element) return;
  element.textContent = storageNotice();
  element.hidden = !element.textContent;
}

function areaCards(detailed) {
  return areas.map((area) => {
    const list = areaLessons(area.id);
    const state = areaProgress(area.id);
    return `<article class="area-card${list.length ? '' : ' pending'}" id="area-${area.id}">
      <header><h${detailed ? 2 : 3}>${area.title}</h${detailed ? 2 : 3}><span class="status-chip" data-status="${state.status}">${state.status}</span></header>
      <p>${area.description}</p>
      ${list.length ? (detailed ? `<dl class="area-facts">
        <div><dt>선수 지식</dt><dd>${area.prerequisite}</dd></div>
        <div><dt>학습 결과</dt><dd>${area.outcome}</dd></div>
        <div><dt>분량</dt><dd>${state.total}개 차시 · 약 ${list.reduce((sum, lesson) => sum + lesson.minutes, 0)}분 (추정)</dd></div>
        <div><dt>진행</dt><dd>${state.done} / ${state.total} 차시 완료${state.legacy ? ' · 이전 영역 완료 기록 있음' : ''}</dd></div>
      </dl>
      <ol class="area-lessons">${list.map((lesson) => `<li><a href="${lessonLink(lesson)}">${lesson.title}</a><span>${getProgress().lessons[lesson.id]?.complete === true ? '완료 · ' : ''}약 ${lesson.minutes}분</span></li>`).join('')}</ol>` :
      `<a href="${lessonLink(list[0])}">${area.title} 시작하기 →</a>`) : ''}
    </article>`;
  }).join('');
}

function renderHome() {
  const state = getProgress();
  const last = lessonById(state.last?.lessonId);
  const anchor = last && hasAnchor(last, state.last.anchor) ? state.last.anchor : '';
  const done = lessons.filter(({ id }) => state.lessons[id]?.complete === true).length;
  document.querySelector('#main-content').innerHTML = `
    <div class="home-intro">
      <div>
        <p class="page-location">홈</p>
        <h1>AI에 들어가다</h1>
        <p class="lead">데이터에서 시작해 모델이 배우는 원리를 직접 확인해 보세요.</p>
        <p>AI가 처음인 학생과 입문자를 위한 학습 공간이에요. 사칙연산으로 시작해 선형회귀를 학습하고 신경망이 예측을 개선하는 과정을 설명할 수 있어요.</p>
        <div class="action-row">
          ${last ? `<a class="ain-button" href="${lessonLink(last, anchor)}">이어서 학습하기</a>` :
            state.last ? '<a class="ain-button" href="./roadmap.html">공개 차시 찾아보기</a>' :
              `<a class="ain-button" href="${lessonLink(first)}">처음 시작하기</a>`}
          <a class="ain-button secondary" href="./roadmap.html">학습 로드맵</a>
        </div>
      </div>
      <div class="home-progress">
        <h2>${last ? '마지막으로 학습한 차시' : '나의 학습 진행도'}</h2>
        ${last ? `<p>${areaById(last.areaId).title} · <strong>${last.title}</strong></p>` : ''}
        ${state.last && !last ? '<p>지난 차시는 현재 목록에서 찾을 수 없어요. 로드맵에서 공개 차시를 골라 주세요.</p>' : ''}
        ${last && state.last.anchor && !anchor ? '<p>지난 소주제가 이동했어요. 차시 시작으로 안내할게요.</p>' : ''}
        <progress max="${lessons.length}" value="${done}" aria-label="전체 차시 완료 수"></progress>
        <p><strong>${done} / ${lessons.length}</strong> 차시 완료</p>
        ${progressText()}
      </div>
    </div>
    <section id="roadmap" aria-labelledby="areas-title">
      <h2 id="areas-title">학습 영역</h2>
      <p class="muted">AI 기초에서 큰 그림을 잡고, 수학 도구를 익힌 뒤 머신러닝과 딥러닝 실험으로 이어가 보세요.</p>
      <div class="area-grid">${areaCards(false)}</div>
    </section>`;
  drawNotice();
}

function renderRoadmap() {
  document.querySelector('#main-content').innerHTML = `
    <header class="page-heading">
      <p class="page-location"><a href="./index.html">홈</a> / 학습 로드맵</p>
      <h1>학습 로드맵</h1>
      <p class="lead">기초 용어에서 수학, 예측, 신경망 순서로 쌓아 가면 다음 영역의 계산을 이해하기 쉬워요.</p>
      <p>필요한 공개 차시부터 골라 시작할 수도 있어요. 예상 시간은 설명, 실험, 문제 풀이를 포함한 추정값이에요.</p>
      ${progressText()}
    </header>
    <div class="roadmap-list">${areaCards(true)}</div>`;
  drawNotice();
}

siteNav();
if (page === 'home' || page === 'roadmap') {
  const draw = page === 'home' ? renderHome : renderRoadmap;
  draw();
  observeProgress(draw);
  window.addEventListener('pageshow', (event) => { if (event.persisted) draw(); });
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
if (page === 'lesson') mountLesson(progressText);
if (page === 'search') mountSearch(document.querySelector('#search-content'));
observeProgress(drawNotice);
drawNotice();
