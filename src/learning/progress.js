import { areaLessons } from '../data/curriculum.js';

export const progressKey = 'ain-learning-v1';
const emptyRecord = () => ({ version: 1, last: null, lessons: {}, assignments: {}, legacy: [] });
const isObject = (value) => value && typeof value === 'object' && !Array.isArray(value);
const changes = new EventTarget();
let notice = '';
let writable = true;

function readRecord() {
  const raw = localStorage.getItem(progressKey);
  if (raw !== null) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.version !== 1 || !isObject(parsed.lessons) || !isObject(parsed.assignments) ||
          !Array.isArray(parsed.legacy) || (parsed.last !== null &&
          (typeof parsed.last?.lessonId !== 'string' || typeof parsed.last?.anchor !== 'string')) ||
          Object.values(parsed.lessons).some((entry) => !isObject(entry))) throw new Error('Invalid progress');
      return parsed;
    } catch {
      notice = '기존 학습 기록을 읽을 수 없어 새 기록으로 시작해요.';
    }
  }
  const initial = emptyRecord();
  for (const id of ['base', 'math', 'ml', 'dl']) {
    if (localStorage.getItem('ain-progress:' + id + '-01') === 'done') initial.legacy.push(id);
  }
  if (initial.legacy.includes('base')) initial.lessons['base-01'] = { complete: true };
  if (initial.legacy.length && !notice) {
    notice = '이전 AI 기초 완료는 유지해요. 분리된 차시의 이전 완료는 영역 기록으로 표시해요.';
  }
  return initial;
}

function load() {
  try {
    return readRecord();
  } catch {
    writable = false;
    notice = '학습 기록을 저장할 수 없어요. 이 화면에서 학습을 계속할 수 있어요.';
    return emptyRecord();
  }
}

let record = load();
export const getProgress = () => record;
export const storageNotice = () => notice;
export const observeProgress = (listener) => changes.addEventListener('change', listener);

export function saveProgress(update) {
  if (writable) {
    try {
      if (localStorage.getItem(progressKey) !== null) record = readRecord();
    } catch {
      writable = false;
    }
  }
  update(record);
  if (writable) {
    try {
      localStorage.setItem(progressKey, JSON.stringify(record));
    } catch {
      writable = false;
    }
  }
  if (!writable) notice = '학습 기록을 저장할 수 없어요. 이 화면에서 학습을 계속할 수 있어요.';
  changes.dispatchEvent(new Event('change'));
}

export function updateLesson(id, values) {
  saveProgress((state) => {
    state.lessons[id] = { ...state.lessons[id], ...values };
  });
}

export function areaProgress(id) {
  const items = areaLessons(id).map((lesson) => record.lessons[lesson.id]);
  const done = items.filter((item) => item?.complete === true).length;
  const legacy = record.legacy.includes(id) && id !== 'base';
  const status = !items.length ? '준비 중' : done === items.length ? '완료' :
    legacy || items.some((item) => item?.visited || item?.complete === true) ? '학습 중' : '시작 전';
  return { done, total: items.length, status, legacy };
}

window.addEventListener('storage', (event) => {
  if (event.key !== progressKey && event.key !== null) return;
  record = load();
  changes.dispatchEvent(new Event('change'));
});

window.addEventListener('pageshow', (event) => {
  if (event.persisted && writable) {
    record = load();
    changes.dispatchEvent(new Event('change'));
  }
});
