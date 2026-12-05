const github = 'https://github.com/AbaD3v/';
const hf = 'https://huggingface.co/';

const repo = (name, label = 'GitHub') => [label, github + name];

const categories = {
  ai: 'ИИ и данные',
  web: 'Веб',
  edu: 'Обучение',
  other: 'Другие',
};

const projects = [
  {
    name: 'MoonAI', categories: ['ai'],
    description: 'Серия экспериментов с языковыми моделями. В веб-демо можно опробовать раннюю модель на 729 млн параметров. Другие версии и датасеты собраны на Hugging Face.',
    stack: ['React', 'TypeScript', 'Tauri'],
    demo: ['Открыть демо', 'https://moonai-psi.vercel.app'],
    links: [repo('moonai'), ['Модели', '#models']],
  },
  {
    name: 'Korshi.kz', categories: ['web'],
    description: 'Личный MVP для поиска соседей по аренде жилья. Опубликовал веб-версию и отдельно собрал демо чат-бота на Hugging Face.',
    stack: ['Next.js', 'TypeScript', 'Prisma'],
    demo: ['Открыть Korshi.kz', 'https://www.korshikz.space/'],
    links: [repo('korshikz', 'Код MVP'), repo('korshi', 'Ранняя версия'), ['Чат-бот', hf + 'spaces/AbaD3v/korshikz-chatbot']],
  },
  {
    name: 'DidaType', categories: ['web', 'edu'],
    description: 'Тренажёр для проверки скорости и точности печати. После теста показывает результат по скорости и ошибкам.',
    stack: ['Next.js', 'TypeScript', 'Supabase'],
    demo: ['Пройти тест', 'https://dida-type.vercel.app'],
    links: [repo('DidaType')],
  },
  {
    name: 'Q’fly', categories: ['web'],
    description: 'Веб-проект для сервиса доставки небольших посылок дронами в Астане. В интерфейсе можно посмотреть, как устроена доставка, и открыть карту.',
    stack: ['Next.js', 'TypeScript', 'Supabase', '2GIS'],
    demo: ['Открыть Q’fly', 'https://qfly.vercel.app'],
    links: [repo('qfly')],
  },
  {
    name: 'SmartShop', categories: ['web'],
    description: 'Интернет-магазин смартфонов. Покупатель может выбрать товар в каталоге, добавить его в корзину и оформить самовывоз. Пункты выдачи собраны на карте.',
    stack: ['Next.js', 'Supabase', 'Leaflet'],
    demo: ['Открыть магазин', 'https://smart-shop-eta-five.vercel.app'],
    links: [repo('SmartShop')],
  },
  {
    name: 'Democracy.kz AI', categories: ['ai', 'web'],
    description: 'Бэкенд чат-бота ищет данные в Supabase и передаёт их Gemini для формирования ответа. Ответы поступают пользователю по мере генерации.',
    stack: ['Python', 'FastAPI', 'Supabase', 'Gemini'],
    links: [repo('DemocracyKzAI')],
  },
  {
    name: 'Ақ-Бота', categories: ['web'],
    aliases: ['Ak Bota', 'Ак-Бота'],
    description: 'Двуязычный сайт детского сада, который я сделал на заказ. Родители могут узнать о группах и кружках и найти материалы детского сада.',
    demo: ['Открыть сайт', 'https://aq-bota.kz/'],
    links: [repo('Aq-bota')],
  },
  {
    name: 'EvoMind', categories: ['ai', 'web'],
    description: 'Веб-интерфейс для общения с MoonAI на базе Qwen3. История диалогов позволяет возвращаться к предыдущим беседам.',
    stack: ['JavaScript', 'MoonAI', 'Qwen3'],
    demo: ['Открыть чат', 'https://evomind-two.vercel.app'],
    links: [repo('EvoMind'), ['Модель на Hugging Face', hf + 'spaces/AbaD3v/MoonAI-8B_qlora_Qwen3']],
  },
  {
    name: 'CodeProof SQL', categories: ['web', 'edu'],
    description: 'Практикум из 15 задач на пяти связанных таблицах интернет-магазина. Запросы выполняются в браузере, а ответы проверяются на нескольких наборах данных.',
    stack: ['SQLite', 'WebAssembly', 'CodeMirror'],
    links: [repo('AbaD3v-AIU')],
  },
  {
    name: 'Voxa', categories: ['ai', 'edu'],
    description: 'Голосовой тренажёр русского, английского и казахского. Можно выбрать сценарий, например собеседование или путешествие, поговорить с ИИ и разобрать ошибки после диалога. Моя роль — основатель и ведущий разработчик.',
    stack: ['React', 'FastAPI'],
    demo: ['Открыть Voxa', 'https://aba-d3v-frontend.vercel.app'],
    links: [repo('AbaD3v-Frontend'), ['Голосовой движок', hf + 'spaces/AbaD3v/voxa-voice-engine']],
  },
  {
    name: 'AgroAI', categories: ['ai'],
    model: 'agro',
    description: 'Платформа для анализа заявок на сельхозсубсидии. Подготавливает данные, рассчитывает оценку заявок с помощью CatBoost и анализирует их с Qwen 2.5 через Ollama.',
    stack: ['Next.js', 'Python', 'CatBoost', 'Qwen', 'Ollama'],
    links: [repo('AgroAI')],
  },
  {
    name: 'BilimShare', categories: ['web', 'edu'],
    model: 'bilim',
    description: 'Платформа для обмена учебными материалами. Пользователи могут делиться ресурсами и обсуждать их.',
    stack: ['React', 'Vite', 'Supabase'],
    demo: ['Открыть BilimShare', 'https://aba-app-gules.vercel.app'],
    links: [repo('aba-app')],
  },
  {
    name: 'English Course', categories: ['web', 'edu'],
    description: 'Учебная платформа по английскому языку с уроками, распределёнными по уровням.',
    stack: ['Next.js', 'TypeScript', 'Supabase'],
    demo: ['Открыть курс', 'https://english-course-pied.vercel.app'],
    links: [repo('english-course')],
  },
  {
    name: 'Байт — Жүйелік программалау', categories: ['web', 'edu'],
    description: 'Учебный сайт по системному программированию на казахском языке.',
    links: [],
  },
  {
    name: 'Саясаттану — Тест', categories: ['web', 'edu'],
    description: 'Веб-тест по политологии на казахском языке.',
    stack: ['HTML', 'JavaScript'],
    demo: ['Пройти тест', 'https://project-zlsaf.vercel.app'],
    links: [repo('-')],
  },
  {
    name: 'Platonus Bot', categories: ['other'],
    description: 'Telegram-бот для мониторинга доступности Platonus.',
    stack: ['Python', 'Telegram'],
    links: [repo('platonusbot')],
  },
  {
    name: 'AbaCode', categories: ['ai'],
    description: 'Эксперименты на Python со скриптами для работы с моделями.',
    stack: ['Python'],
    links: [repo('AbaCode')],
  },
  {
    name: 'Apex Drift Simulator', categories: ['other'],
    model: 'apex',
    description: 'Игровой проект про дрифт для Яндекс Игр.',
    stack: ['Unity'],
    links: [repo('Apex_Drift_Simulator')],
  },
  {
    name: 'Any', categories: ['other'],
    description: 'Прототип браузерной многопользовательской игры.',
    stack: ['Node.js', 'Express', 'Socket.IO'],
    links: [repo('Any')],
  },
  {
    name: 'Ad', categories: ['other'],
    description: 'Игровой прототип для браузера.',
    stack: ['Node.js', 'Express', 'Socket.IO'],
    links: [repo('Ad')],
  },
  ...['online', 'ServerChecker'].map(name => ({
    name, categories: ['other'], description: 'Репозиторий без опубликованного кода.',
    links: [repo(name)],
  })),
];

const list = document.querySelector('#project-list');
const count = document.querySelector('#catalog-count');
const empty = document.querySelector('#empty');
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
const featuredModels = new Map([...document.querySelectorAll('#projects .feature')].map(feature => {
  const model = feature.querySelector('[data-model]').dataset.model;
  return [feature.querySelector('h3').textContent, model];
}));

function normalizeSearch(value) {
  return value.normalize('NFKC').toLocaleLowerCase('ru')
    .replaceAll('ё', 'е').replace(/[.'’‘‐‑–-]/gu, '');
}

function catalogCover(model) {
  const cover = document.createElement('div');
  cover.className = 'cover catalog-cover cover-' + model;
  cover.dataset.model = model;
  const poster = document.createElement('img');
  poster.className = 'project-poster';
  poster.src = './assets/models/' + model + '.webp';
  poster.width = 660;
  poster.height = 420;
  poster.alt = '';
  poster.setAttribute('loading', 'lazy');
  poster.setAttribute('decoding', 'async');
  const canvas = document.createElement('canvas');
  canvas.className = 'project-canvas';
  canvas.width = 660;
  canvas.height = 420;
  canvas.setAttribute('aria-hidden', 'true');
  const trigger = document.createElement('button');
  trigger.className = 'model-open';
  trigger.type = 'button';
  trigger.hidden = true;
  trigger.textContent = 'Рассмотреть 3D';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', 'model-inspector');
  cover.append(poster, canvas, trigger);
  return cover;
}

const items = projects.map(project => {
  const article = document.createElement('article');
  article.className = 'project';
  article.tabIndex = -1;
  article.dataset.kind = project.categories[0];
  const title = document.createElement('h3');
  title.textContent = project.name;
  const kind = document.createElement('p');
  kind.className = 'project-kind';
  kind.textContent = project.categories.map(category => categories[category]).join(' · ');
  const details = document.createElement('div');
  details.className = 'project-details';
  const summary = document.createElement('p');
  summary.textContent = project.description;
  details.append(summary);

  if (project.stack?.length) {
    const stack = document.createElement('ul');
    stack.className = 'stack';
    stack.setAttribute('aria-label', 'Технологии');
    for (const technology of project.stack) {
      const item = document.createElement('li');
      item.textContent = technology;
      stack.append(item);
    }
    details.append(stack);
  }
  const featuredModel = featuredModels.get(project.name);
  const model = project.model ?? featuredModel;
  if (model) article.id = 'project-' + model;
  if (project.model) details.append(catalogCover(project.model));

  const heading = document.createElement('header');
  heading.className = 'project-heading';
  const headingText = document.createElement('div');
  headingText.append(kind, title);
  heading.append(headingText);
  if (featuredModel) {
    const poster = document.createElement('img');
    poster.className = 'catalog-poster cover-' + featuredModel;
    poster.src = './assets/models/' + featuredModel + '.webp';
    poster.alt = '';
    poster.width = 96;
    poster.height = 64;
    poster.setAttribute('loading', 'lazy');
    poster.setAttribute('decoding', 'async');
    heading.append(poster);
  }

  const links = document.createElement('div');
  links.className = 'project-links';
  const destinations = project.demo ? [project.demo, ...project.links] : project.links;
  for (const destination of destinations) {
    const [label, href] = destination;
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    link.setAttribute('aria-label', `${project.name} · ${label}`);
    if (destination === project.demo) link.className = 'project-demo';
    links.append(link);
  }
  if (featuredModel) {
    const scene = document.createElement('a');
    scene.href = '#showcase-' + featuredModel;
    scene.textContent = 'К 3D-сцене';
    scene.setAttribute('aria-label', project.name + ' · К 3D-сцене');
    scene.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const actions = document.querySelector(scene.hash + ' .feature-links');
      if (!actions) return;
      catalogReturn.href = '#' + article.id;
      catalogReturn.hidden = false;
      actions.append(catalogReturn);
    });
    links.append(scene);
  }

  article.append(heading, details);
  if (links.childElementCount) article.append(links);
  const keywords = normalizeSearch([
    project.name,
    project.description,
    kind.textContent,
    ...(project.stack ?? []),
    ...(project.aliases ?? []),
    ...destinations.flat(),
  ].join(' '));

  return {article, keywords, categories: project.categories, hasDemo: Boolean(project.demo), hasModel: Boolean(model)};
});

let activeCategory = 'all';
let saveTimer;

function filterProjects() {
  const terms = normalizeSearch(search.value).trim().split(/\s+/u).filter(Boolean);
  let shown = 0;

  for (const {article, keywords, categories, hasDemo, hasModel} of items) {
    const matchesCategory = activeCategory === 'all' || categories.includes(activeCategory);
    const matchesFeatures = (!withDemo.checked || hasDemo) && (!withModel.checked || hasModel);
    const matchesQuery = terms.every(term => keywords.includes(term));
    article.hidden = !(matchesCategory && matchesFeatures && matchesQuery);
    if (!article.hidden) shown++;
  }

  const label = shown < items.length ? `Найдено ${shown} из ${items.length}`
    : `${shown} ${projectNoun[projectCount.select(shown)]}`;
  if (count.textContent !== label) count.textContent = label;
  empty.hidden = shown > 0;
  reset.disabled = activeCategory === 'all' && !search.value && !withDemo.checked && !withModel.checked;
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

function restoreFilters() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  const params = new URL(location.href).searchParams;
  const category = params.get('category');
  search.value = (params.get('q') ?? '').slice(0, search.maxLength);
  withDemo.checked = params.get('demo') === '1';
  withModel.checked = params.get('model') === '1';
  selectCategory(Object.hasOwn(categories, category) ? category : 'all');
  filterProjects();
}

function saveFilters() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  const url = new URL(location.href);
  for (const [key, value] of [
    ['q', search.value.trim()],
    ['category', activeCategory === 'all' ? '' : activeCategory],
    ['demo', withDemo.checked ? '1' : ''],
    ['model', withModel.checked ? '1' : ''],
  ]) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

function updateFilters() {
  filterProjects();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveFilters, 360);
}

for (const button of buttons) {
  button.addEventListener('click', () => {
    selectCategory(button.dataset.category);
    updateFilters();
  });
}

function resetFilters() {
  search.value = '';
  withDemo.checked = withModel.checked = false;
  selectCategory('all');
  search.focus();
  updateFilters();
}

reset.addEventListener('click', resetFilters);
document.querySelector('#empty-reset').addEventListener('click', resetFilters);
search.addEventListener('input', updateFilters);
withDemo.addEventListener('change', updateFilters);
withModel.addEventListener('change', updateFilters);
filters.addEventListener('submit', event => event.preventDefault());
document.addEventListener('click', event => {
  if (saveTimer !== undefined && !event.defaultPrevented && event.target.closest?.('a[href]')) saveFilters();
});
window.addEventListener('popstate', restoreFilters);
list.append(...items.map(item => item.article));
restoreFilters();
filters.hidden = false;

if (location.hash.startsWith('#project-')) {
  requestAnimationFrame(() => {
    const target = document.getElementById(location.hash.slice(1));
    if (target && !target.hidden) target.scrollIntoView({behavior: 'instant'});
  });
}
