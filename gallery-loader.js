const projects = document.querySelector('#projects');
const covers = [...document.querySelectorAll('#projects [data-model], #catalog [data-model]')];

function loadShowcase(onDemand = false) {
  return import('./project-models.js?v=portfolio-17')
    .then(module => module.mountShowcase(projects, covers, {onDemand}))
    .catch(() => null);
}

function enableOnDemand() {
  let renderer;
  let latest;
  for (const cover of covers) {
    const article = cover.closest('article');
    const trigger = cover.querySelector('.model-open');
    const name = article.querySelector('h3').textContent;
    const label = 'Рассмотреть 3D-модель ' + name;
    trigger.setAttribute('aria-label', label);
    trigger.hidden = false;
    trigger.addEventListener('click', async () => {
      if (trigger.getAttribute('aria-disabled') === 'true') return;
      latest = trigger;
      trigger.setAttribute('aria-disabled', 'true');
      trigger.setAttribute('aria-busy', 'true');
      trigger.setAttribute('aria-label', 'Загрузка 3D-модели ' + name);
      trigger.textContent = 'Загрузка 3D…';

      renderer ??= loadShowcase(true);
      const showcase = await renderer;
      trigger.removeAttribute('aria-busy');
      trigger.removeAttribute('aria-disabled');
      trigger.setAttribute('aria-label', label);
      trigger.textContent = 'Рассмотреть 3D';
      if (latest !== trigger || article.hidden) return;

      try {
        if (showcase?.openModel(cover)) return;
      } catch {
        // The static poster and project links are still available.
      }
      trigger.textContent = '3D недоступно';
      trigger.setAttribute('aria-label', '3D недоступно для ' + name);
      trigger.setAttribute('aria-disabled', 'true');
    });
  }
}

function observeCovers() {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    const load = () => loadShowcase();
    if ('requestIdleCallback' in window) requestIdleCallback(load, {timeout: 850});
    else setTimeout(load, 0);
  }, {rootMargin: '120px'});
  for (const cover of covers) observer.observe(cover);
}

if (projects && covers.length) {
  if (navigator.connection?.saveData) {
    if (typeof document.querySelector('#model-inspector')?.showModal === 'function') enableOnDemand();
  } else if ('IntersectionObserver' in window) {
    observeCovers();
  }
}
