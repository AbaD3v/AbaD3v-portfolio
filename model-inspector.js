const initialView = {yaw: .22, pitch: .06, zoom: 1};

export function createInspector(dialog, draw, onStateChange, scenes = []) {
  if (typeof dialog?.showModal !== 'function') return null;

  const header = dialog.querySelector('.inspector-header');
  const title = dialog.querySelector('h2');
  const canvas = dialog.querySelector('canvas');
  const context = canvas.getContext('2d');
  if (!context) return null;
  const maxWidth = canvas.width;

  const zoom = dialog.querySelector('input[type="range"]');
  const minZoom = Number(zoom.min);
  const maxZoom = Number(zoom.max);
  const constrainZoom = value => Math.round(Math.max(minZoom, Math.min(maxZoom, value)));
  const zoomSteps = [...dialog.querySelectorAll('[data-zoom]')].map(button => ({
    button, step: Number(button.dataset.zoom),
  }));
  const zoomReadout = dialog.querySelector('output');
  const play = dialog.querySelector('[data-play]');
  const scenePicker = dialog.querySelector('[data-scene]');
  const feedback = dialog.querySelector('.inspector-feedback');
  if (scenes.length > 1) {
    scenePicker.replaceChildren(...scenes.map(({id, name}) => new Option(name, id)));
    scenePicker.hidden = false;
  }
  const view = {...initialView};
  let selected = null;
  let source = null;
  const pointers = new Map();
  let pinch = null;
  let time = 0;
  let playing = false;
  let paintFrame = 0;

  function cancelPaint() {
    if (paintFrame) cancelAnimationFrame(paintFrame);
    paintFrame = 0;
  }

  function paint() {
    cancelPaint();
    if (selected && dialog.open) draw(selected.art, context, canvas.width, canvas.height, time, view);
  }

  function requestPaint() {
    if (paintFrame || !dialog.open) return;
    paintFrame = requestAnimationFrame(() => {
      paintFrame = 0;
      paint();
    });
  }

  function resize() {
    if (!dialog.open) return;
    const headerHeight = Math.ceil(header.getBoundingClientRect().height);
    dialog.style.setProperty('--inspector-header-height', headerHeight + 'px');
    const {width, height} = canvas.getBoundingClientRect();
    const visibleWidth = Math.min(width, height * 11 / 7);
    const density = Math.min(window.devicePixelRatio || 1, 1.5);
    const grid = Math.floor(Math.min(visibleWidth * density, maxWidth) / 11);
    if (grid > 0 && canvas.width !== grid * 11) {
      canvas.width = grid * 11;
      canvas.height = grid * 7;
    }
    paint();
  }

  if ('ResizeObserver' in window) {
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);
    sizeObserver.observe(header, {box: 'border-box'});
  }

  function setPlaying(value) {
    playing = value;
    play.setAttribute('aria-pressed', String(playing));
    onStateChange();
  }

  function turn(yaw, pitch) {
    view.yaw = (view.yaw + yaw) % (2 * Math.PI);
    view.pitch = Math.max(-1.1, Math.min(1.1, view.pitch + pitch));
  }

  function reset() {
    Object.assign(view, initialView);
    setZoom(selected?.art.fitZoom ?? initialView.zoom * 100);
  }

  function atZoomLimit(step) {
    return zoom.valueAsNumber === (step < 0 ? minZoom : maxZoom);
  }

  function setZoom(value) {
    const percent = constrainZoom(value);
    view.zoom = percent / 100;
    zoom.value = String(percent);
    zoom.setAttribute('aria-valuetext', percent + '%');
    zoomReadout.value = percent + '%';
    for (const {button, step} of zoomSteps) {
      button.setAttribute('aria-disabled', String(atZoomLimit(step)));
    }
    requestPaint();
  }

  function pinchDistance() {
    const [first, second] = pointers.values();
    return Math.max(1, Math.hypot(first.x - second.x, first.y - second.y));
  }

  function pauseRotation() {
    if (playing) setPlaying(false);
  }

  function endDrag(event) {
    if (pointers.delete(event.pointerId)) pinch = null;
  }

  function setScene(card, name) {
    selected = card;
    time = card.time;
    pointers.clear();
    pinch = null;
    title.textContent = name;
    scenePicker.value = card.cover.dataset.model;
    feedback.textContent = '';
    const style = getComputedStyle(card.cover);
    for (const property of ['--stage-light', '--stage-dark']) {
      dialog.style.setProperty(property, style.getPropertyValue(property));
    }
    reset();
  }

  scenePicker.addEventListener('change', () => {
    if (!dialog.open || !selected || scenePicker.value === selected.cover.dataset.model) return;
    const next = scenes.find(({id}) => id === scenePicker.value);
    let card;
    try { card = next?.prepare(); } catch {}
    if (!card) {
      scenePicker.value = selected.cover.dataset.model;
      feedback.textContent = 'Эту сцену не удалось открыть.';
      return;
    }
    setScene(card, next.name);
    setPlaying(false);
    dialog.scrollTop = 0;
  });

  zoom.addEventListener('input', () => {
    pauseRotation();
    setZoom(zoom.valueAsNumber);
  });
  for (const {button, step} of zoomSteps) {
    button.addEventListener('click', () => {
      if (atZoomLimit(step)) return;
      pauseRotation();
      setZoom(zoom.valueAsNumber + step);
    });
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    pointers.set(event.pointerId, {x: event.clientX, y: event.clientY});
    canvas.setPointerCapture(event.pointerId);
    if (pointers.size === 2) pinch = {distance: pinchDistance(), zoom: Number(zoom.value)};
  });
  canvas.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    if (!pinch && Math.hypot(dx, dy) <= (playing ? 3 : 0)) return;
    pointers.set(event.pointerId, {x: event.clientX, y: event.clientY});
    if (pinch) {
      const percent = constrainZoom(pinch.zoom * pinchDistance() / pinch.distance);
      if (percent === zoom.valueAsNumber) return;
      pauseRotation();
      setZoom(percent);
    } else {
      const oldPitch = view.pitch;
      turn(dx * .012, dy * .010);
      if (!dx && view.pitch === oldPitch) return;
      pauseRotation();
      requestPaint();
    }
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, endDrag);
  }
  const directions = {
    ArrowLeft: [-.16, 0],
    ArrowRight: [.16, 0],
    ArrowUp: [0, -.12],
    ArrowDown: [0, .12],
  };
  const zoomKeys = {'+': 10, '=': 10, '-': -10};
  canvas.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = directions[event.key];
    const zoomStep = zoomKeys[event.key];
    if (!direction && !zoomStep && event.key !== 'Home') return;
    event.preventDefault();
    if (zoomStep && atZoomLimit(zoomStep)) return;
    pauseRotation();
    if (direction) {
      turn(...direction);
      requestPaint();
    } else if (zoomStep) setZoom(zoom.valueAsNumber + zoomStep);
    else reset();
  });
  dialog.querySelector('[data-reset]').addEventListener('click', () => {
    pauseRotation();
    reset();
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  play.addEventListener('click', () => setPlaying(!playing));
  window.addEventListener('popstate', () => {
    if (!dialog.open) return;
    source = null;
    dialog.close();
  });
  dialog.addEventListener('close', () => {
    cancelPaint();
    selected = null;
    pointers.clear();
    pinch = null;
    setPlaying(false);
    const focusTarget = source?.hidden ? source.closest('article') : source;
    source = null;
    if (!focusTarget) return;
    focusTarget.focus({preventScroll: true});
    if (document.activeElement !== focusTarget) return;

    const {top, bottom, left, right} = focusTarget.getBoundingClientRect();
    const viewport = window.visualViewport;
    const viewportTop = viewport?.offsetTop ?? 0;
    const viewportLeft = viewport?.offsetLeft ?? 0;
    const style = getComputedStyle(focusTarget);
    const outline = (parseFloat(style.outlineWidth) || 0) + Math.max(0, parseFloat(style.outlineOffset) || 0);
    const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const clippedInline = left < viewportLeft + outline || right + outline > viewportLeft + (viewport?.width ?? window.innerWidth);
    if (top < Math.max(viewportTop + outline, scrollPadding) ||
        bottom + outline > viewportTop + (viewport?.height ?? window.innerHeight) || clippedInline) {
      const isCard = focusTarget.matches('article');
      focusTarget.scrollIntoView({block: isCard ? 'nearest' : 'center', inline: clippedInline && !isCard ? 'center' : 'nearest'});
    }
  });

  return {
    get open() { return dialog.open; },
    get playing() { return playing; },
    show(card, name, trigger) {
      if (dialog.open) return;
      source = trigger;
      setScene(card, name);
      dialog.showModal();
      setPlaying(false);
      resize();
    },
    advance(elapsed) {
      if (!playing) return;
      time += elapsed;
      turn(elapsed * .45, 0);
      paint();
    },
    refresh(card) { if (selected === card) paint(); },
    pause() { if (dialog.open) setPlaying(false); },
    close() { if (dialog.open) dialog.close(); },
  };
}
