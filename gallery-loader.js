const projects = document.querySelector('#projects');
const covers = [...document.querySelectorAll('#projects [data-model], #catalog [data-model]')];
const canOpenModel = typeof document.querySelector('#model-inspector')?.showModal === 'function';
const retryKey = 'abad3v:retry-model';
const retry = projects && covers.length ? takeRetryCover() : null;
const canObserve = 'IntersectionObserver' in window;
const saveData = Boolean(navigator.connection?.saveData);
const manualPreviews = !saveData && canObserve && canOpenModel
  && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const resumePreviews = Boolean(retry && !saveData && !manualPreviews && canObserve);
let renderer;
let latest;
let showReloadOptions;
let restoreCatalogLinks;

async function loadShowcase(onDemand = false) {
  const module = await import('./project-models.js?v=portfolio-103');
  try {
    return module.mountShowcase(projects, covers, {
      onDemand,
      autoPreviews: !onDemand || resumePreviews,
      onAvailabilityChange(available) {
        if (!canOpenModel) return;
        if (available) restoreCatalogLinks = enableCatalogPreview(onDemand);
        else restoreCatalogLinks?.();
      },
    });
  } catch { return null; }
}

function getShowcase(onDemand = false) {
  if (!renderer) {
    renderer = loadShowcase(onDemand);
    renderer.then(
      showcase => { if (!showcase) restoreCatalogLinks?.(); },
      () => {
        restoreCatalogLinks?.();
        if (!canOpenModel) return;
        if (showReloadOptions) showReloadOptions();
        else showReloadOptions = enableOnDemand(true);
      },
    );
  }
  return renderer;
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
  const models = covers.map(cover => {
    const article = cover.closest('article');
    const trigger = cover.querySelector('.model-open');
    const name = article.querySelector('h3').textContent;
    return {cover, article, trigger, name};
  });

  function requireReload() {
    needsReload = true;
    for (const {trigger, name} of models) {
      trigger.removeAttribute('aria-busy');
      trigger.removeAttribute('aria-disabled');
      trigger.textContent = 'Обновить';
      trigger.setAttribute('aria-label', 'Обновить страницу и открыть 3D-модель ' + name);
    }
  }

  for (const {cover, article, trigger, name} of models) {
    const openLabel = 'Рассмотреть 3D-модель ' + name;
    trigger.setAttribute('aria-label', openLabel);
    trigger.hidden = false;
    trigger.addEventListener('click', async () => {
      if (article.hidden || trigger.getAttribute('aria-disabled') === 'true') return;
      if (navigator.onLine === false && (needsReload || !renderer)) {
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
      const href = location.href;
      latest = trigger;
      trigger.setAttribute('aria-disabled', 'true');
      trigger.setAttribute('aria-busy', 'true');
      trigger.setAttribute('aria-label', 'Загрузка 3D-модели ' + name);
      trigger.textContent = 'Загрузка…';

      let showcase;
      try {
        showcase = await getShowcase(true);
      } catch {
        return;
      }
      trigger.removeAttribute('aria-busy');
      trigger.removeAttribute('aria-disabled');
      trigger.setAttribute('aria-label', openLabel);
      trigger.textContent = 'Рассмотреть 3D';
      if (latest !== trigger || href !== location.href || article.hidden) return;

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
  if (needsReload) requireReload();
  return requireReload;
}

function enableGalleryStart() {
  const button = projects.querySelector('.model-toggle');
  let needsReload = false;
  button.textContent = 'Запустить 3D';
  button.hidden = false;

  async function start() {
    if (button.getAttribute('aria-disabled') === 'true') return;
    if (navigator.onLine === false && (needsReload || !renderer)) {
      if (!needsReload) button.textContent = 'Повторить 3D';
      return;
    }
    if (needsReload) {
      location.reload();
      return;
    }
    button.setAttribute('aria-busy', 'true');
    button.setAttribute('aria-disabled', 'true');
    button.textContent = 'Загрузка 3D…';
    try {
      const showcase = await getShowcase(true);
      if (!showcase) {
        button.textContent = '3D недоступно';
        return;
      }
      if (showcase.startPreviews()) button.removeEventListener('click', start);
      else button.textContent = 'Повторить 3D';
      button.removeAttribute('aria-disabled');
    } catch {
      needsReload = true;
      button.textContent = 'Обновить страницу';
      button.removeAttribute('aria-disabled');
    } finally {
      button.removeAttribute('aria-busy');
    }
  }

  button.addEventListener('click', start);
}

function enableCatalogPreview(onDemand) {
  const restore = [];
  for (const link of document.querySelectorAll('#project-list a[href^="#showcase-"]')) {
    const target = document.getElementById(link.hash.slice(1));
    const cover = target?.querySelector('[data-model]');
    if (!cover) continue;
    const result = link.closest('.project');
    const name = target.querySelector('h3').textContent;
    const originalText = link.textContent;
    const originalLabel = link.getAttribute('aria-label');
    const openLabel = 'Открыть 3D';

    function showLink(text) {
      link.textContent = text;
      link.setAttribute('aria-label', text + ' — ' + name);
    }

    function restoreLink() {
      link.textContent = originalText;
      if (originalLabel === null) link.removeAttribute('aria-label');
      else link.setAttribute('aria-label', originalLabel);
      link.removeAttribute('aria-haspopup');
      link.removeAttribute('aria-busy');
      link.removeEventListener('click', openPreview, true);
    }

    async function openPreview(event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (navigator.onLine === false && !renderer) return;
      event.preventDefault();
      if (link.hasAttribute('aria-busy')) return;

      const href = location.href;
      latest = link;
      link.setAttribute('aria-busy', 'true');
      showLink('Загрузка…');
      let showcase;
      try { showcase = await getShowcase(onDemand); } catch {}
      link.removeAttribute('aria-busy');
      if (link.hasAttribute('aria-haspopup')) showLink(openLabel);
      if (latest !== link || href !== location.href || result.hidden) return;

      try {
        if (showcase?.openModel(cover, link)) return;
      } catch {
        // Continue to the project and its poster if the viewer cannot open.
      }
      restoreLink();
      link.click();
    }

    showLink(openLabel);
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', openPreview, true);
    restore.push(restoreLink);
  }
  return () => restore.forEach(reset => reset());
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
      getShowcase();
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
  const onDemand = Boolean(retry || saveData || manualPreviews);
  if (canOpenModel && (onDemand || canObserve)) restoreCatalogLinks = enableCatalogPreview(onDemand);
  if (onDemand) {
    if (canOpenModel) {
      showReloadOptions = enableOnDemand();
      retry?.querySelector('.model-open').click();
    }
    if (manualPreviews) enableGalleryStart();
  } else if (canObserve) {
    observeCovers();
  }
}
