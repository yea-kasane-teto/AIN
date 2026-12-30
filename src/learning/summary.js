import { summaries } from '../data/summaries.js';

export function lessonSummary(lessonId) {
  const items = summaries[lessonId];
  if (!items?.length) return '';
  return `<section class="lesson-section" id="summary" aria-labelledby="summary-title">
    <h2 id="summary-title">핵심 정리</h2>
    <dl class="lesson-summary">
      ${items.map(([term, explanation]) => `<div><dt>${term}</dt><dd>${explanation}</dd></div>`).join('')}
    </dl>
  </section>`;
}
