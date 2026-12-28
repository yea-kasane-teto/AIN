import { areaLessons, lessonLink } from '../data/curriculum.js';

const list = areaLessons(document.body.dataset.area);
const url = new URL(location.href);
const requested = url.searchParams.get('lesson');
const selected = list.find((lesson) => lesson.id === requested);
let anchor = url.hash.slice(1);
try {
  anchor = decodeURIComponent(anchor);
} catch {
  anchor = '�';
}
const anchored = list.find((lesson) => lesson.topics.some((topic) => topic.id === anchor));
const lesson = selected || (!requested && anchored) || list[0];

const context = new URLSearchParams();
for (const key of ['from', 'at']) {
  if (url.searchParams.has(key)) context.set(key, url.searchParams.get(key));
}
if (requested && !selected) context.set('unavailable', 'lesson');

location.replace(lessonLink(lesson, anchor, context));
