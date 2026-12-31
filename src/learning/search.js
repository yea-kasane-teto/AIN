import { areaById, lessonLink, lessons } from '../data/curriculum.js';

const normalize = (value) => value.normalize('NFKC').toLocaleLowerCase('ko').trim();
export const searchExamples = ['학습률', '벡터 내적', '선형회귀', '역전파'];

export function mountSearch(root) {
  const index = lessons.flatMap((item) => {
    const area = areaById(item.areaId);
    return item.topics.map((topic) => ({
      area, lesson: item, topic,
      title: normalize(topic.title),
      content: normalize([topic.description, topic.keywords].join(' ')),
      words: normalize([area.title, item.title, topic.title, topic.description, topic.keywords].join(' ')),
    }));
  });
  root.innerHTML = `
    <form class="study-search" role="search" aria-label="전체 학습 검색">
      <label class="visually-hidden" for="all-search">전체 학습 검색</label>
      <div class="search-actions">
        <input id="all-search" type="search" name="q" placeholder="예: 역전파, 벡터 내적" autocomplete="off">
        <button type="submit" class="ain-button">검색</button>
        <button type="reset" class="ain-button secondary">초기화</button>
      </div>
    </form>
    <p class="search-status muted" role="status"></p>
    <div class="search-examples">
      <h2>이런 개념을 찾아보세요</h2>
      ${searchExamples.map((term) =>
        `<a href="?q=${encodeURIComponent(term)}">${term}</a>`).join('')}
    </div>
    <ol class="search-results"></ol>`;
  const form = root.querySelector('form');
  const input = form.elements.q;
  const status = root.querySelector('.search-status');
  const results = root.querySelector('ol');
  const examples = root.querySelector('.search-examples');

  function render() {
    const words = normalize(input.value).split(/\s+/).filter(Boolean);
    examples.hidden = words.length > 0;
    const matches = words.length ? index.flatMap((entry) => {
      if (!words.every((word) => entry.words.includes(word))) return [];
      const rank = words.reduce((sum, word) => sum + (entry.title.includes(word) ? 3 : entry.content.includes(word) ? 1 : 0), 0);
      return [{ ...entry, rank }];
    }).sort((left, right) => right.rank - left.rank) : [];
    status.textContent = words.length ? `소주제 ${matches.length}개` : '배우고 싶은 개념의 이름이나 키워드를 입력해 보세요.';
    results.innerHTML = matches.map((entry) => `
      <li><h2><a href="${lessonLink(entry.lesson, entry.topic.id)}">${entry.topic.title}</a></h2>
        <p class="search-result-context">${entry.area.title} / ${entry.lesson.title}</p>
        <p>${entry.topic.description}</p></li>`).join('');
    if (words.length && !matches.length) {
      results.innerHTML = '<li class="search-empty"><h2>일치하는 소주제가 없어요</h2><p>검색어를 줄이거나 다른 단어로 찾아보세요.</p><a href="./roadmap.html">전체 차시 보기</a></li>';
    }
  }

  input.value = new URLSearchParams(location.search).get('q') || '';
  input.addEventListener('input', render);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    render();
    const url = new URL(location.href);
    if (input.value.trim()) url.searchParams.set('q', input.value.trim());
    else url.searchParams.delete('q');
    history.replaceState(null, '', url);
    const first = results.querySelector('li');
    if (first && normalize(input.value)) {
      first.tabIndex = -1;
      first.focus();
    }
  });
  form.addEventListener('reset', (event) => {
    event.preventDefault();
    input.value = '';
    history.replaceState(null, '', location.pathname);
    render();
    input.focus();
  });
  render();
}
