import { observeProgress, storageNotice } from './progress.js';

export function progressText() {
  return `<p class="muted storage-info">학습 기록은 이 브라우저에 저장돼요.</p>
    <p data-storage-message class="storage-message" role="status" hidden></p>`;
}

function drawNotice() {
  const target = document.querySelector('[data-storage-message]');
  if (!target) return;
  target.textContent = storageNotice();
  target.hidden = !target.textContent;
}

export function watchStorageNotice() {
  observeProgress(drawNotice);
  drawNotice();
}
