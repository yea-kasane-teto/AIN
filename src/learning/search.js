import { areaById, lessonLink, lessons } from '../data/curriculum.js';

const normalize = (value) => value.normalize('NFKC').toLocaleLowerCase('ko').trim();

export function mountSearch(root, lesson = null) {
  const index = (lesson ? [lesson] : lessons).flatMap((item) => {
    const area = areaById(item.areaId);
    return item.topics.map((topic) => ({
      area, lesson: item, topic,
      title: normalize(topic.title),
      content: normalize([topic.description, topic.keywords].join(' ')),
      words: normalize([area.title, item.title, topic.title, topic.description, topic.keywords].join(' ')),
    }));
  });
  const label = lesson ? '이 차시 검색' : '전체 학습 검색';
  root.innerHTML = `
    <form class="study-search" role="search" aria-label="${label}">
      <label for="${lesson ? 'lesson-search' : 'all-search'}">${label}</label>
      <div class="search-actions">
        <input id="${lesson ? 'lesson-search' : 'all-search'}" type="search" name="q" placeholder="${lesson ? '이 차시의 소주제' : '예: 역전파, 벡터 내적'}" autocomplete="off">
        <button type="submit" class="ain-button">검색</button>
        <button type="reset" class="ain-button secondary">초기화</button>
      </div>
    </form>
    <p class="search-status muted" role="status"></p>
    <ol class="search-results"></ol>`;
  const form = root.querySelector('form');
  const input = form.elements.q;
  const status = root.querySelector('.search-status');
  const results = root.querySelector('ol');

  function render() {
    const words = normalize(input.value).split(/\s+/).filter(Boolean);
    const matches = words.length ? index.flatMap((entry) => {
      if (!words.every((word) => entry.words.includes(word))) return [];
      const rank = words.reduce((sum, word) => sum + (entry.title.includes(word) ? 3 : entry.content.includes(word) ? 1 : 0), 0);
      return [{ ...entry, rank }];
    }).sort((left, right) => right.rank - left.rank) : [];
    status.textContent = words.length ? `소주제 ${matches.length}개` :
      lesson ? '현재 차시의 제목, 설명, 키워드를 찾아요.' : '공개 차시의 제목, 설명, 키워드를 찾아요.';
    results.innerHTML = matches.map((entry) => `
      <li><p class="muted">${entry.area.title} → ${entry.lesson.title}</p>
        <a href="${lesson ? '#' + entry.topic.id : lessonLink(entry.lesson, entry.topic.id)}">${entry.topic.title}</a>
        <p>${entry.topic.description}</p></li>`).join('');
    if (words.length && !matches.length) {
      results.innerHTML = '<li>검색어를 줄이거나 다른 단어로 다시 검색해 보세요. <a href="./roadmap.html">전체 차시 보기</a></li>';
    }
  }

  if (!lesson) input.value = new URLSearchParams(location.search).get('q') || '';
  input.addEventListener('input', render);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    render();
    if (!lesson) {
      const url = new URL(location.href);
      if (input.value.trim()) url.searchParams.set('q', input.value.trim());
      else url.searchParams.delete('q');
      history.replaceState(null, '', url);
    }
    const first = results.querySelector('li');
    if (first && normalize(input.value)) {
      first.tabIndex = -1;
      first.focus();
    }
  });
  form.addEventListener('reset', (event) => {
    event.preventDefault();
    input.value = '';
    if (!lesson) history.replaceState(null, '', location.pathname);
    render();
    input.focus();
  });
  render();
}
