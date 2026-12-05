const header = document.querySelector('.masthead');
const links = [...header.querySelectorAll('.nav a')];
const sections = links.map(link => document.getElementById(link.hash.slice(1)));
let frame = 0;
let current = -1;

function updateNavigation() {
  frame = 0;
  const edge = Math.max(0, header.getBoundingClientRect().bottom) + 48;
  let active = sections.findLastIndex(section => section.getBoundingClientRect().top <= edge);
  const page = document.documentElement;
  if (window.scrollY > 0 && page.scrollHeight - window.scrollY - window.innerHeight < 8) active = sections.length - 1;
  if (active === current) return;
  links[current]?.removeAttribute('aria-current');
  links[active]?.setAttribute('aria-current', 'location');
  current = active;
}

function requestUpdate() {
  if (!frame) frame = requestAnimationFrame(updateNavigation);
}

function updateHeader() {
  const height = header.getBoundingClientRect().height;
  header.classList.toggle('is-tall', height * 3 > window.innerHeight);
  const sticky = getComputedStyle(header).position === 'sticky';
  const offset = sticky ? Math.ceil(height + 12) + 'px' : '1rem';
  document.documentElement.style.setProperty('--anchor-offset', offset);
  requestUpdate();
}

if ('ResizeObserver' in window) {
  const headerObserver = new ResizeObserver(updateHeader);
  headerObserver.observe(header);
}
window.addEventListener('scroll', requestUpdate, {passive: true});
window.addEventListener('resize', updateHeader);
window.addEventListener('pageshow', updateHeader);
updateHeader();

const jump = document.querySelector('.project-jump');
jump.addEventListener('click', event => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (event.target.closest('a')) jump.open = false;
});
