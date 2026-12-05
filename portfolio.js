const list = document.querySelector('#project-list');
const count = document.querySelector('#catalog-count');
const empty = document.querySelector('#empty');
const emptyTitle = empty.querySelector('h3');
const emptyMessage = empty.querySelector('p');
const emptyReset = document.querySelector('#empty-reset');
const filters = document.querySelector('#filters');
const search = document.querySelector('#query');
const reset = document.querySelector('#catalog-reset');
const catalogReturn = document.createElement('a');
catalogReturn.textContent = 'К результатам';
const withDemo = document.querySelector('#with-demo');
const withModel = document.querySelector('#with-model');
const buttons = [...filters.querySelectorAll('[data-category]')];
const projectCount = new Intl.PluralRules('ru');
const projectNoun = {one: 'проект', few: 'проекта', many: 'проектов'};

function normalizeSearch(value) {
  return value.normalize('NFKC').toLocaleLowerCase('ru')
    .replaceAll('ё', 'е').replace(/[.'’‘‐‑–-]/gu, '');
}

const items = [...list.querySelectorAll('.project')].map(article => {
  const texts = [...article.querySelectorAll('h3, .project-kind, .project-details p, .stack li, .project-links a')]
    .map(element => element.textContent);
  const links = [...article.querySelectorAll('.project-links a')].map(link => link.getAttribute('href'));
  const keywords = normalizeSearch([article.dataset.aliases ?? '', ...texts, ...links].join(' '));

  return {
    article,
    keywords,
    categories: article.dataset.categories.split(' '),
    hasDemo: Boolean(article.querySelector('.project-demo')),
    hasModel: Boolean(article.querySelector('[data-model], a[href^="#showcase-"]')),
  };
});

for (const scene of list.querySelectorAll('a[href^="#showcase-"]')) {
  scene.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const actions = document.querySelector(scene.hash + ' .feature-links');
    if (!actions) return;
    catalogReturn.href = '#' + scene.closest('.project').id;
    catalogReturn.hidden = false;
    actions.append(catalogReturn);
  });
}

let committedQuery = '';
let activeCategory = 'all';
let saveTimer;
let filtersHideMatches = false;

function filterProjects() {
  const terms = normalizeSearch(committedQuery).trim().split(/\s+/u).filter(Boolean);
  let shown = 0;
  let hasQueryMatch = false;

  for (const {article, keywords, categories, hasDemo, hasModel} of items) {
    const matchesCategory = activeCategory === 'all' || categories.includes(activeCategory);
    const matchesFeatures = (!withDemo.checked || hasDemo) && (!withModel.checked || hasModel);
    const matchesQuery = terms.every(term => keywords.includes(term));
    hasQueryMatch ||= matchesQuery;
    article.hidden = !(matchesCategory && matchesFeatures && matchesQuery);
    if (!article.hidden) shown++;
  }

  const label = shown < items.length ? `${shown} из ${items.length}`
    : `${shown} ${projectNoun[projectCount.select(shown)]}`;
  if (count.textContent !== label) count.textContent = label;
  filtersHideMatches = shown === 0 && terms.length > 0 && hasQueryMatch;
  if (shown === 0) {
    emptyTitle.textContent = filtersHideMatches ? 'Фильтры скрыли совпадения' : 'Нет совпадений';
    emptyMessage.textContent = filtersHideMatches
      ? 'После снятия фильтров запрос сохранится.'
      : 'Измените параметры поиска или откройте весь каталог.';
    emptyReset.textContent = filtersHideMatches ? 'Снять фильтры' : 'Показать все проекты';
  }
  empty.hidden = shown > 0;
  reset.disabled = activeCategory === 'all' && !committedQuery && !withDemo.checked && !withModel.checked;
  if (catalogReturn.isConnected) {
    catalogReturn.hidden = document.getElementById(catalogReturn.hash.slice(1)).hidden;
  }
}

function selectCategory(category) {
  activeCategory = category;
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.category === category));
  }
}

function needsCatalogAnchor(hash) {
  if (!hash) return committedQuery.trim() !== '' || activeCategory !== 'all' || withDemo.checked || withModel.checked;
  let id;
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    return false;
  }
  const target = document.getElementById(id);
  return target?.parentElement === list && target.hidden;
}

function restoreFilters() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  const params = new URL(location.href).searchParams;
  const category = params.get('category');
  committedQuery = (params.get('q') ?? '').slice(0, search.maxLength);
  search.value = committedQuery;
  withDemo.checked = params.get('demo') === '1';
  withModel.checked = params.get('model') === '1';
  selectCategory(buttons.some(button => button.dataset.category === category) ? category : 'all');
  filterProjects();
  if (needsCatalogAnchor(location.hash)) location.replace('#catalog');
}

function saveFilters() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  const url = new URL(location.href);
  for (const [key, value] of [
    ['q', committedQuery.trim()],
    ['category', activeCategory === 'all' ? '' : activeCategory],
    ['demo', withDemo.checked ? '1' : ''],
    ['model', withModel.checked ? '1' : ''],
  ]) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (needsCatalogAnchor(url.hash)) url.hash = 'catalog';
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

function updateFilters() {
  filterProjects();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveFilters, 360);
}

function commitQuery() {
  if (committedQuery === search.value) return;
  committedQuery = search.value;
  updateFilters();
}

for (const button of buttons) {
  button.addEventListener('click', () => {
    selectCategory(button.dataset.category);
    updateFilters();
  });
}

function clearFilters() {
  withDemo.checked = withModel.checked = false;
  selectCategory('all');
}

function resetFilters() {
  committedQuery = '';
  search.value = committedQuery;
  clearFilters();
  search.focus();
  updateFilters();
}

function focusSearchResult() {
  const result = items.find(({article}) => !article.hidden)?.article ?? empty;
  const heading = result.querySelector('h3');
  heading.tabIndex = -1;
  heading.focus({preventScroll: true});
  result.scrollIntoView({block: 'start'});
}

reset.addEventListener('click', resetFilters);
emptyReset.addEventListener('click', () => {
  if (!filtersHideMatches) {
    resetFilters();
    return;
  }
  clearFilters();
  filterProjects();
  saveFilters();
  focusSearchResult();
});
search.addEventListener('input', event => {
  if (!event.isComposing) commitQuery();
});
search.addEventListener('compositionend', commitQuery);
withDemo.addEventListener('change', updateFilters);
withModel.addEventListener('change', updateFilters);
filters.addEventListener('submit', event => {
  event.preventDefault();
  saveFilters();
  focusSearchResult();
});
document.addEventListener('click', event => {
  if (saveTimer !== undefined && !event.defaultPrevented && event.target.closest?.('a[href], .model-open')) saveFilters();
}, {capture: true});
window.addEventListener('popstate', restoreFilters);
filters.hidden = false;
restoreFilters();
