import { getProgress, updateLesson } from './progress.js';

export function mountQuiz(section, lesson, questions, reviewLink, refreshCompletion) {
  if (!questions.length) {
    section.hidden = true;
    return;
  }

  let current = getProgress().lessons[lesson.id]?.quiz;
  if (!questions.every(({ id, options }) => Number.isInteger(current?.answers?.[id]) &&
      current.answers[id] >= 0 && current.answers[id] < options.length)) current = null;

  section.innerHTML = `
    <h2>확인 문제</h2>
    <p>모든 문제에 답하고 해설을 확인해 보세요. 오답을 복습한 뒤 다시 풀 수 있어요.</p>
    <form>
      ${questions.map((question, index) => `
        <fieldset class="question">
          <legend>${index + 1}. ${question.prompt}</legend>
          ${question.options.map((option, optionIndex) => `
            <label><input type="radio" required name="${question.id}" value="${optionIndex}"> ${option}</label>
          `).join('')}
          <div class="feedback" hidden></div>
        </fieldset>`).join('')}
      <div class="action-row">
        <button class="ain-button">답 제출하기</button>
        <button class="ain-button secondary" type="button" data-explain hidden>해설 확인하기</button>
        <button class="ain-button secondary" type="button" data-retry hidden>다시 풀기</button>
      </div>
      <p class="quiz-status" role="status"></p>
    </form>`;
  const form = section.querySelector('form');
  const submit = form.querySelector('button');
  const explain = form.querySelector('[data-explain]');
  const retry = form.querySelector('[data-retry]');
  const status = form.querySelector('.quiz-status');

  function show() {
    const submitted = Boolean(current);
    const reviewed = current?.reviewed === true;
    const score = questions.filter((question) => current?.answers[question.id] === question.answer).length;
    form.querySelectorAll('fieldset').forEach((fieldset, index) => {
      const question = questions[index];
      const answer = current?.answers[question.id];
      const correct = answer === question.answer;
      fieldset.querySelectorAll('input').forEach((input) => {
        input.checked = Number(input.value) === answer;
        input.disabled = submitted;
      });
      const feedback = fieldset.querySelector('.feedback');
      feedback.hidden = !reviewed;
      if (reviewed) {
        feedback.innerHTML = `<p><strong>${correct ? '정답' : '오답'}</strong> · ${question.explanations[answer]}</p>
          ${correct ? '' : `<p><strong>정답:</strong> ${question.options[question.answer]}. ${question.explanations[question.answer]}</p>
          <a href="${reviewLink(question.topic)}">관련 개념 복습하기</a>`}`;
      }
    });
    submit.hidden = submitted;
    explain.hidden = !submitted || reviewed;
    retry.hidden = !submitted;
    status.textContent = !submitted ? '답을 제출하면 이번 응시 결과가 저장돼요.' :
      `${questions.length}문항 중 ${score}개 정답 · 정답률 ${Math.round(100 * score / questions.length)}% · ${reviewed ? '해설 확인 완료' : '해설 확인 전'}`;
    refreshCompletion(reviewed);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const answers = new FormData(form);
    if (current || questions.some(({ id }) => answers.get(id) === null)) return;
    current = { answers: Object.fromEntries(questions.map(({ id }) => [id, Number(answers.get(id))])), reviewed: false };
    updateLesson(lesson.id, { quiz: current });
    show();
    explain.focus();
  });
  explain.addEventListener('click', () => {
    current = { ...current, reviewed: true };
    updateLesson(lesson.id, { quiz: current });
    show();
    const firstFeedback = form.querySelector('.feedback');
    firstFeedback.tabIndex = -1;
    firstFeedback.focus();
  });
  retry.addEventListener('click', () => {
    current = null;
    updateLesson(lesson.id, { quiz: null });
    show();
    form.querySelector('input').focus();
  });
  show();
}
