import { areaById, areaLessons, areaLink, hasAnchor, lessonById, lessonLink, lessons } from '../data/curriculum.js';
import { quizzes } from '../data/quizzes.js';
import { prerequisites } from '../data/prerequisites.js';
import { assignments } from '../data/assignments.js';
import { learningArtwork } from '../components/learningTheme.js';
import { getProgress, observeProgress, saveProgress, updateLesson } from './progress.js';
import { mountQuiz } from './quiz.js';
import { mountExperiments } from './experiments.js';

const anchorFromUrl = () => {
  try { return decodeURIComponent(location.hash.slice(1)); } catch { return '\uFFFD'; }
};

function reviewLink(target, anchor, origin, originAnchor) {
  const context = new URLSearchParams({ from: origin.id, at: originAnchor });
  return lessonLink(target, anchor, context);
}

export function mountLesson(progressText) {
  const main = document.querySelector('#main-content');
  const area = areaById(document.body.dataset.area);
  const availableLessons = areaLessons(area.id);
  const params = new URLSearchParams(location.search);
  const anchor = anchorFromUrl();
  const requested = params.get('lesson');
  const selected = availableLessons.find((item) => item.id === requested);
  const linked = !requested && availableLessons.find((item) => item.topics.some((topic) => topic.id === anchor));
  const lesson = selected || linked || availableLessons[0];
  if (!lesson) return;
  const content = document.querySelector('#lessonContent');

  if (area.id === 'base') window.AINBaseLesson.render(content);
  for (const section of content.querySelectorAll('[data-searchable]')) {
    if (!lesson.topics.some((topic) => topic.id === section.id)) {
      section.hidden = true;
      continue;
    }
    const title = section.querySelector('.section-title-row h3');
    if (title) {
      const heading = document.createElement('h2');
      heading.id = title.id;
      heading.innerHTML = title.innerHTML;
      title.replaceWith(heading);
    }
  }

  const origin = lessonById(params.get('from'));
  const originAnchor = params.get('at') || 'lesson-start';
  const returnLink = origin && hasAnchor(origin, originAnchor) ?
    `<div class="return-row"><a class="ain-button secondary" href="${lessonLink(origin, originAnchor)}">← ${originAnchor === 'quiz' ? '확인 문제로' : '이전 학습 위치로'} 돌아가기</a></div>` : '';

  for (const topic of lesson.topics) {
    const targetSection = document.getElementById(topic.id);
    if (!targetSection) continue;
    const links = (prerequisites[lesson.id + '/' + topic.id] || []).map(([id, anchor, label]) => {
      const target = lessonById(id);
      return target && hasAnchor(target, anchor) ?
        `<li><a href="${reviewLink(target, anchor, lesson, topic.id)}">${label}</a></li>` :
        `<li>${label} · 준비 중 또는 이동된 개념 · <a href="./roadmap.html">공개 차시 보기</a></li>`;
    });
    if (links.length) targetSection.querySelector('.section-title-row').insertAdjacentHTML('afterend',
      `<aside class="prerequisite"><strong>선수 개념 복습</strong><ul>${links.join('')}</ul></aside>`);
    if (returnLink && topic.id === anchor) {
      targetSection.querySelector('.section-title-row').insertAdjacentHTML('afterend', returnLink);
      targetSection.insertAdjacentHTML('beforeend', returnLink);
    }
  }

  const questions = quizzes[lesson.id] || [];
  const task = assignments[lesson.id];
  const readingAnchors = ['lesson-start', ...lesson.topics.map((topic) => topic.id), 'quiz', 'assignment', 'completion']
    .filter((id) => hasAnchor(lesson, id));
  const index = lessons.indexOf(lesson);
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const nextInArea = next?.areaId === lesson.areaId;
  const unavailable = (requested && !selected) ||
    (anchor && !hasAnchor(lesson, anchor) && !['top', 'main-content'].includes(anchor));
  const requestedAnchor = unavailable ? 'lesson-start' : anchor;

  document.title = lesson.title + ' | AIN';
  main.insertAdjacentHTML('afterbegin', `
    <div class="course-start" id="lesson-start" tabindex="-1">
      <nav class="breadcrumb" aria-label="현재 위치"><a href="./">홈</a><span aria-hidden="true">/</span><a href="${areaLink(area.id)}">${area.title}</a><span aria-hidden="true">/</span><span aria-current="page">${lesson.title}</span></nav>
      <section class="course-banner hero-slide hero-theme-${area.id}" aria-labelledby="lesson-title">
        <div class="hero-copy">
          <p class="lesson-meta">${area.title} ${availableLessons.indexOf(lesson) + 1}차시 · 약 ${lesson.minutes}분 (추정)</p>
          <h1 id="lesson-title">${lesson.title}</h1>
          <dl class="lesson-goals"><div><dt>학습 목표</dt><dd>${lesson.goal}</dd></div><div><dt>선수 개념</dt><dd>${lesson.prerequisite}</dd></div></dl>
        </div>
        ${learningArtwork(area)}
      </section>
      ${unavailable ? '<p class="storage-message">요청한 차시 또는 소주제를 찾을 수 없어 이 차시의 시작을 열었어요. <a href="./roadmap.html">공개 차시 목록</a></p>' : ''}
      ${params.has('from') && !returnLink ? '<p class="storage-message">원래 학습 위치를 찾을 수 없어요. <a href="./roadmap.html">공개 차시 목록</a>에서 이어서 학습할 수 있어요.</p>' : ''}
      ${progressText()}
    </div>${returnLink}`);
  content.querySelectorAll('svg[role="img"][viewBox]').forEach((graph) => {
    const width = Number(graph.getAttribute('viewBox').split(/\s+/)[2]);
    if (width < 400) return;
    const frame = document.createElement('div');
    frame.className = 'graph-scroll';
    frame.tabIndex = 0;
    frame.setAttribute('role', 'region');
    frame.setAttribute('aria-label', graph.getAttribute('aria-label') || '가중치 업데이트 그래프');
    graph.before(frame);
    frame.append(graph);
  });
  mountExperiments(lesson);
  content.insertAdjacentHTML('beforeend', `
    <section class="lesson-section" id="quiz"></section>
    ${task ? '<section class="lesson-section assignment" id="assignment"></section>' : ''}
    ${returnLink}
    <section class="lesson-section completion" id="completion">
      <h2>학습 완료</h2>
      <p>${questions.length ? '모든 문항에 답하고 해설을 확인하면 정답률에 상관없이 차시를 완료할 수 있어요.' : '위 학습 목표를 확인했다면 차시를 완료 표시할 수 있어요.'}
        완료는 이 차시를 마쳤다는 표시예요. 퀴즈와 다음 차시는 언제든 다시 열 수 있어요.</p>
      <div class="action-row"><button type="button" class="ain-button" id="completeLesson" aria-pressed="false">이 차시 학습 완료</button><span id="completionStatus" role="status"></span></div>
      <nav class="lesson-pagination" aria-label="이전과 다음 차시">
        <a class="ain-button secondary" href="${previous ? lessonLink(previous) : areaLink(area.id)}">← ${previous ? previous.title : '영역 목록'}</a>
        <a class="ain-button secondary" href="${nextInArea ? lessonLink(next) : areaLink(area.id)}">${nextInArea ? next.title : '영역 목록'} →</a>
        ${next && !nextInArea ? `<a class="ain-button secondary" href="${lessonLink(next)}">다음 영역 · ${areaById(next.areaId).title} →</a>` : ''}
      </nav>
    </section>`);

  const completeButton = document.querySelector('#completeLesson');
  const completionStatus = document.querySelector('#completionStatus');
  let reviewed = false;
  function drawCompletion() {
    const complete = getProgress().lessons[lesson.id]?.complete === true;
    completeButton.textContent = complete ? '완료 표시 취소' : '이 차시 학습 완료';
    completeButton.setAttribute('aria-pressed', String(complete));
    completeButton.disabled = !complete && questions.length > 0 && !reviewed;
    completionStatus.textContent = complete ? '완료' : completeButton.disabled ? '문제 응답 및 해설 확인 필요' : '완료 표시 가능';
  }
  mountQuiz(document.querySelector('#quiz'), lesson, questions,
    (topic) => reviewLink(lesson, topic, lesson, 'quiz'),
    (value) => { reviewed = value; drawCompletion(); });
  if (task) mountAssignment(document.querySelector('#assignment'), lesson, task);
  drawCompletion();
  observeProgress(drawCompletion);
  completeButton.addEventListener('click', () => {
    updateLesson(lesson.id, { complete: getProgress().lessons[lesson.id]?.complete !== true });
  });

  setupReadingPosition(lesson, readingAnchors, requestedAnchor);
}

function mountAssignment(section, lesson, task) {
  section.innerHTML = `
    <h2>적용 과제 · ${task.title}</h2>
    <p><strong>사용할 입력</strong> · ${task.input}</p>
    <ol>${task.steps.map((step) => `<li>${step}</li>`).join('')}</ol>
    <div class="action-row">${task.labs.map(([id, anchor, label]) => {
      const target = lessonById(id);
      return `<a class="ain-button secondary" href="${target === lesson ? '#' + anchor : reviewLink(target, anchor, lesson, 'assignment')}">${label} 열기</a>`;
    }).join('')}</div>
    <details><summary>자기 점검 기준</summary><p>${task.check}</p></details>
    <label class="assignment-check"><input type="checkbox"> 실험을 마치고 결과를 내 말로 설명했어요.</label>
    <p class="muted">과제 기록은 차시 완료 및 퀴즈 결과와 별도로 저장돼요.</p>`;
  const check = section.querySelector('input');
  const refresh = () => { check.checked = getProgress().assignments[lesson.id] === true; };
  check.addEventListener('change', () => {
    const checked = check.checked;
    saveProgress((state) => { state.assignments[lesson.id] = checked; });
  });
  observeProgress(refresh);
  refresh();
}

function setupReadingPosition(lesson, anchors, initialAnchor) {
  const header = document.querySelector('[data-site-header]');
  const targets = anchors.map((id) => document.getElementById(id)).filter(Boolean);
  let current = '';
  let frame;
  let anchorScrollY;

  function setPosition(id) {
    if (id === current) return;
    current = id;
    saveProgress((state) => {
      state.last = { lessonId: lesson.id, anchor: id };
      state.lessons[lesson.id] = { ...state.lessons[lesson.id], visited: true };
    });
  }

  function moveTo(id, focus = false) {
    const target = targets.find((element) => element.id === id);
    if (!target) return false;
    setPosition(id);
    if (focus) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    target.scrollIntoView();
    anchorScrollY = window.scrollY;
    return true;
  }

  function onScroll() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (window.scrollY === anchorScrollY) return;
      anchorScrollY = undefined;
      const line = header.getBoundingClientRect().bottom + 26;
      const currentTarget = targets.findLast((element) => element.getBoundingClientRect().top <= line);
      setPosition(currentTarget?.id || 'lesson-start');
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('hashchange', () => {
    const anchor = anchorFromUrl();
    if (!anchor) moveTo('lesson-start');
    else moveTo(anchor, true);
  });
  if (!moveTo(initialAnchor)) setPosition('lesson-start');
}
