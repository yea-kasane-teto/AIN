// Move the mounted controls themselves so changing sections never resets a lab.
export function arrangeReadingLabs(content) {
  const panels = [];
  for (const section of content.querySelectorAll('[data-searchable]:not([hidden])')) {
    const comparison = section.querySelector('.experiment-comparison');
    if (!comparison) continue;

    const panel = document.createElement('div');
    panel.className = 'reading-lab';
    panel.tabIndex = 0;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', section.querySelector('h2').textContent.trim() + ' 실험');
    const supplement = section.querySelector('.dl-supplement');
    const experiment = section.querySelector('.experiment-card');
    const dataLab = section.querySelector('.ml-lab');
    const toolbar = section.querySelector('.ml-toolbar');

    if (supplement) {
      const body = supplement.querySelector('.dl-supplement-body');
      supplement.before(body.querySelector('.dl-observe'), body.querySelector('.mission'));
      supplement.after(body.querySelector('.dl-takeaway'));
      supplement.open = true;
      panel.append(supplement);
    } else if (experiment) {
      const results = experiment.querySelector('.result-panel');
      if (results) {
        experiment.before(experiment.querySelector('.experiment-intro'), experiment.querySelector('.mission'));
        panel.append(results);
        experiment.after(...results.querySelectorAll('.experiment-equation, .experiment-note'));
      } else {
        experiment.closest('.lesson-grid').before(experiment.querySelector('.mission'));
        panel.append(experiment);
      }
    } else if (dataLab) {
      panel.append(dataLab.querySelector('.ml-visual-panel'));
    } else if (toolbar) {
      panel.append(section.querySelector('.ml-charts'));
    } else {
      continue;
    }

    const text = document.createElement('div');
    text.className = 'reading-text';
    comparison.remove();
    text.append(...section.children);
    section.append(text, panel, comparison);
    section.classList.add('reading-step');
    panels.push(panel);
  }

  if (!panels.length) return;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      entry.target.classList.toggle('in-view', entry.isIntersecting);
    }
  }, { rootMargin: '0px 0px -6% 0px' });
  panels.forEach((panel) => observer.observe(panel));
}
