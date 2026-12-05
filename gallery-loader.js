const projects = document.querySelector('#projects');
const covers = [...document.querySelectorAll('#projects [data-model], #catalog [data-model]')];
const canOpenModel = typeof document.querySelector('#model-inspector')?.showModal === 'function';
const retryKey = 'abad3v:retry-model';

async function loadShowcase(onDemand = false) {
  const module = await import('./project-models.js?v=portfolio-17');
  try { return module.mountShowcase(projects, covers, {onDemand}); } catch { return null; }
}

function reloadForModel(article) {
  try { sessionStorage.setItem(retryKey, article.id); } catch {}
  history.replaceState(history.state, '', '#' + article.id);
  location.reload();
}

function takeRetryCover() {
  try {
    const id = sessionStorage.getItem(retryKey);
    if (!id) return null;
    sessionStorage.removeItem(retryKey);
    return covers.find(cover => cover.closest('article').id === id) ?? null;
  } catch { return null; }
}

function enableOnDemand(needsReload = false) {
  let renderer;
  let latest;
  const models = covers.map(cover => {
    const article = cover.closest('article');
    const trigger = cover.querySelector('.model-open');
    const name = article.querySelector('h3').textContent;
    return {cover, article, trigger, name};
  });

  function showReloadOptions() {
    for (const {trigger, name} of models) {
      trigger.removeAttribute('aria-busy');
      trigger.removeAttribute('aria-disabled');
      trigger.textContent = 'Обновить страницу';
      trigger.setAttribute('aria-label', 'Обновить страницу и открыть 3D-модель ' + name);
    }
  }

  for (const {cover, article, trigger, name} of models) {
    const openLabel = 'Рассмотреть 3D-модель ' + name;
    trigger.setAttribute('aria-label', openLabel);
    trigger.hidden = false;
    trigger.addEventListener('click', async () => {
      if (article.hidden || trigger.getAttribute('aria-disabled') === 'true') return;
      if (navigator.onLine === false) {
        if (needsReload) {
          trigger.setAttribute('aria-label', 'Обновить страницу для 3D-модели ' + name + ' после подключения к интернету');
        } else {
          trigger.textContent = 'Повторить 3D';
          trigger.setAttribute('aria-label', 'Повторить 3D для ' + name + ' после подключения к интернету');
        }
        return;
      }
      if (needsReload) {
        reloadForModel(article);
        return;
      }
      latest = trigger;
      trigger.setAttribute('aria-disabled', 'true');
      trigger.setAttribute('aria-busy', 'true');
      trigger.setAttribute('aria-label', 'Загрузка 3D-модели ' + name);
      trigger.textContent = 'Загрузка 3D…';

      let showcase;
      try {
        renderer ??= loadShowcase(true);
        showcase = await renderer;
      } catch {
        needsReload = true;
        showReloadOptions();
        return;
      }
      trigger.removeAttribute('aria-busy');
      trigger.removeAttribute('aria-disabled');
      trigger.setAttribute('aria-label', openLabel);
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
  if (needsReload) showReloadOptions();
}

function observeCovers() {
  const nearby = new Set();
  let queued = false;
  let started = false;

  function remember(entries) {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) nearby.add(target);
      else nearby.delete(target);
    }
  }

  function canLoad() {
    return nearby.size > 0 && !document.hidden && navigator.onLine !== false;
  }

  function schedule() {
    if (started || queued || !canLoad()) return;
    queued = true;
    const load = () => {
      queued = false;
      remember(observer.takeRecords());
      if (!canLoad()) return;
      started = true;
      observer.disconnect();
      window.removeEventListener('online', schedule);
      document.removeEventListener('visibilitychange', schedule);
      loadShowcase().catch(() => {
        if (canOpenModel) enableOnDemand(true);
      });
    };
    if ('requestIdleCallback' in window) requestIdleCallback(load, {timeout: 850});
    else setTimeout(load, 0);
  }

  const observer = new IntersectionObserver(entries => {
    remember(entries);
    schedule();
  }, {rootMargin: '120px'});

  window.addEventListener('online', schedule);
  document.addEventListener('visibilitychange', schedule);
  for (const cover of covers) observer.observe(cover);
}

if (projects && covers.length) {
  const retry = takeRetryCover();
  if (retry || navigator.connection?.saveData) {
    if (canOpenModel) {
      enableOnDemand();
      retry?.querySelector('.model-open').click();
    }
  } else if ('IntersectionObserver' in window) {
    observeCovers();
  }
}
