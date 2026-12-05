import {createMotionPreference} from './motion-preference.js?v=portfolio-14';

const turn = 2 * Math.PI;

const vertexSource = `
  attribute vec3 point;
  attribute vec3 detail;
  uniform vec2 fit;
  uniform vec4 orientation;
  uniform vec2 sweepDirection;
  uniform float time;
  varying mediump vec4 light;

  void main() {
    float angle = time * detail.x;
    float c = cos(angle);
    float s = sin(angle);
    vec3 p = point;
    p.xy = mat2(c, s, -s, c) * p.xy;
    float passing = smoothstep(0.86, 0.995, dot(normalize(p.xy), sweepDirection));
    float sweep = passing * smoothstep(0.24, 0.58, detail.x);

    vec2 pitch = orientation.xy;
    vec2 yaw = orientation.zw;
    p.yz = mat2(pitch.x, pitch.y, -pitch.y, pitch.x) * p.yz;
    p.xz = mat2(yaw.x, yaw.y, -yaw.y, yaw.x) * p.xz;

    float w = 1.0 - 0.18 * p.z;
    gl_Position = vec4(p.xy * fit, 0.0, w);
    float shimmer = 0.8 + 0.2 * sin(time * 1.75 + 8.0 * p.x + 4.0 * p.y);
    float depth = 0.84 + 0.21 * p.z;
    vec3 amber = mix(vec3(1.0, 0.27, 0.042), vec3(1.0, 0.76, 0.43), detail.y);
    vec3 color = mix(amber, vec3(0.26, 0.72, 0.78), max(0.0, -detail.y));
    color = mix(color, vec3(1.0, 0.89, 0.62), sweep * 0.35);
    light = vec4(color, min(1.0, detail.z * depth * (shimmer * 1.64 + sweep * 0.38)));
  }
`;

const fragmentSource = `
  precision mediump float;
  varying mediump vec4 light;

  void main() {
    gl_FragColor = light;
  }
`;

const atmosphereVertexSource = `
  attribute vec2 corner;
  uniform float aspect;
  uniform vec2 viewpoint;
  uniform mediump vec2 tilt;
  varying mediump vec2 uv;
  varying mediump vec3 smokeCoordinates;

  void main() {
    uv = corner * 0.5 + 0.5;
    gl_Position = vec4(corner, 0.0, 1.0);

    // The triangle interpolates the smoke coordinates as the portal tilts.
    vec2 p = vec2((uv.x - 0.50 + viewpoint.x * 0.075) * min(aspect, 1.9), uv.y);
    vec2 wake = p + vec2(-0.48 * tilt.y * (p.y - 0.52), 0.18 * (tilt.x - 0.54) * p.x);
    vec2 stream = vec2(wake.x * 2.8, (wake.y - wake.x * 0.24) * 7.5);
    smokeCoordinates = vec3(stream, p.x);
  }
`;

const atmosphereFragmentSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif

  varying mediump vec2 uv;
  varying mediump vec3 smokeCoordinates;
  uniform float phase;
  uniform mediump vec2 tilt;

  float hash(vec2 p) {
    vec3 h = fract(vec3(p.xyx) * 0.1031);
    h += dot(h, h.yzx + 19.19);
    return fract((h.x + h.y) * h.z);
  }

  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    vec2 blend = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), blend.x),
               mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), blend.x), blend.y);
  }

  float wisps(vec2 p) {
    mat2 rotate = mat2(0.8, -0.6, 0.6, 0.8);
    return 0.55 * noise(p) + 0.29 * noise(rotate * p * 2.08 + 6.7)
         + 0.16 * noise(p * 4.31 + 12.6);
  }

  void main() {
    vec2 wind = vec2(cos(phase), sin(phase));
    vec2 p = vec2(smokeCoordinates.z, uv.y);
    float edge = smoothstep(0.0, 0.11, uv.x) * smoothstep(0.0, 0.10, 1.0 - uv.x);

    // Curl and stretch the noise into long streams that drift around the ring.
    vec2 stream = smokeCoordinates.xy;
    vec2 bend = vec2(noise(stream + wind * 1.28),
                     noise(stream + vec2(4.7, 8.3) - wind.yx));
    float density = wisps(stream + (bend - 0.5) * 2.6 - wind * vec2(1.22, 1.7));
    float arc = 0.30 + 0.17 * sin(p.x * 3.9 + wind.x * 0.62) + 0.05 * wind.y;
    float plume = 1.0 - smoothstep(0.018, 0.24, abs(p.y - arc));
    float upper = 1.0 - smoothstep(0.035, 0.28, abs(p.y - 0.74 - p.x * 0.42 + 0.06 * wind.y));
    float fog = smoothstep(0.31, 0.73, density) * (0.38 * plume + 0.31 * upper);
    fog *= edge * smoothstep(0.14, 0.25, p.y) * smoothstep(0.0, 0.17, 1.0 - p.y);
    vec3 smokeColor = mix(vec3(0.33, 0.065, 0.035), vec3(1.0, 0.39, 0.14), density);
    vec4 smoke = vec4(smokeColor * fog, fog);

    // Broken ripples spread across the floor and catch the light from the portal.
    if (p.y <= 0.012 || p.y >= 0.25) {
      gl_FragColor = smoke;
      return;
    }
    float floorY = p.y + 0.013 * sin(p.x * 12.0 + phase);
    float floorMask = smoothstep(0.012, 0.045, p.y) * (1.0 - smoothstep(0.15, 0.25, p.y));
    float spread = mix(1.0, 0.44, smoothstep(0.02, 0.19, p.y));
    float width = (p.x - 0.12 - wind.x * 0.06) / spread;
    float flood = 1.0 - smoothstep(0.03, 0.56, abs(width));
    float breaks = noise(vec2(p.x * 15.0, floorY * 57.0) + wind * 0.7);
    float ripple = sin(floorY * 177.0 + phase * 3.0 + breaks * 2.6);
    float glint = smoothstep(0.55, 0.96, ripple) * smoothstep(0.28, 0.76, breaks);
    float pulse = 0.68 + 0.19 * sin(phase * 2.0 + p.x * 8.0) + 0.11 * wind.y;
    float rippleLight = flood * pulse * (0.14 + 0.53 * glint);
    // The portal's tilt shifts and compresses its broken reflection on the floor.
    vec2 reflected = vec2((p.x + 0.21 * tilt.y) * 1.15, floorY - 0.124);
    reflected.y = (reflected.y + 0.07 * tilt.y * reflected.x) * (7.5 + 4.5 * tilt.x);
    float reflectedDistance = dot(reflected, reflected);
    float reflectedRim = 1.0 - smoothstep(0.025, 0.15, abs(reflectedDistance - 0.23));
    float rimLight = reflectedRim * (0.09 + 0.26 * glint);
    float shine = edge * floorMask * (rippleLight + rimLight * (1.0 - rippleLight));
    vec3 lightColor = mix(vec3(0.91, 0.19, 0.045), vec3(1.0, 0.67, 0.32), glint);

    gl_FragColor = vec4(lightColor * shine, shine) + smoke * (1.0 - shine);
  }
`;

const atmosphereCopySource = `
  precision mediump float;
  varying mediump vec2 uv;
  uniform sampler2D atmosphere;

  void main() {
    gl_FragColor = texture2D(atmosphere, uv);
  }
`;

function makePortal() {
  const vertices = [];
  let seed = 2914;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function vertex(radius, angle, z, style) {
    vertices.push(radius * Math.cos(angle), radius * Math.sin(angle), z, ...style);
  }

  function arc(radius, start, sweep, z, style, ripple = 0) {
    const steps = Math.max(2, Math.ceil(sweep * 36));
    for (let i = 0; i < steps; i++) {
      for (const step of [i, i + 1]) {
        const angle = start + sweep * step / steps;
        vertex(radius + ripple * Math.sin(13 * angle + start), angle,
          z + ripple * Math.cos(9 * angle + start), style);
      }
    }
  }

  // Fine scales and segmented bands around the portal.
  arc(1.42, 0, turn, -0.09, [0, .24, .25]);
  arc(1.31, 0, turn, -0.11, [0, .25, .4]);
  arc(1.35, 0, turn, -0.11, [0, .1, .16]);
  for (let i = 0; i < 144; i++) {
    const angle = turn * i / 144;
    const major = i % 12 === 0;
    const style = [0, major ? .7 : .12, major ? .85 : .29];
    vertex(major ? 1.34 : 1.385, angle, -.08, style);
    vertex(1.42, angle, -.08, style);
  }

  for (let i = 0; i < 11; i++) {
    const angle = turn * i / 11;
    arc(1.26, angle, .27, .04, [-.18, .7, .8]);
    arc(1.22, angle + .035, .22, .04, [-.18, .34, .48]);
    arc(1.49, angle + .08, .12, -.05, [.12, i % 4 === 0 ? -.93 : .31, .53]);
  }

  for (let i = 0; i < 6; i++) {
    const start = turn * i / 6 + .19;
    const style = [.13, i % 3 === 1 ? -.88 : .57, .64];
    arc(1.46, start, .2, -.035, style);
    arc(1.5, start + .024, .151, -.035, style);
    vertex(1.46, start, -.035, style);
    vertex(1.5, start + .024, -.035, style);
    vertex(1.46, start + .2, -.035, style);
    vertex(1.5, start + .175, -.035, style);
  }

  // Threads form the bright inner rim, layered front to back.
  for (let i = 0; i < 192; i++) {
    const start = random() * turn;
    const radius = .99 + random() * .17;
    const speed = .32 + random() * .47;
    arc(radius, start, .16 + random() * 1.35, (random() - .5) * .32,
      [speed, random() ** 1.5, .15 + random() * .42], .008 + random() * .04);
  }

  for (let i = 0; i < 24; i++) {
    const angle = turn * i / 24;
    arc(.91, angle, .14, .1, [-.42, .66, .57]);
    const style = [-.42, .24, .33];
    vertex(.87, angle, .09, style);
    vertex(.91, angle, .1, style);
  }

  // Broken orbits and short particle trails drift around the opening.
  for (let i = 0; i < 108; i++) {
    const start = random() * turn;
    const radius = 1.12 + random() * .51;
    arc(radius, start, .003 + random() * .034, (random() - .5) * .52,
      [i % 4 === 0 ? -.42 : .64, .35 + random() * .65, .15 + random() * .54]);
  }
  for (let i = 0; i < 4; i++) {
    arc(1.52 + i * .052, i * 1.61, .95, (i - 1.5) * .08, [-.085, -.57, .33], .009);
  }

  return new Float32Array(vertices);
}

function createProgram(gl, vertexCode, fragmentCode) {
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  const vertex = compile(gl.VERTEX_SHADER, vertexCode);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentCode);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

function createAtmosphereTarget(gl) {
  const program = createProgram(gl, atmosphereVertexSource, atmosphereCopySource);
  if (!program) return null;
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  if (!texture || !framebuffer) {
    gl.deleteTexture(texture);
    gl.deleteFramebuffer(framebuffer);
    gl.deleteProgram(program);
    return null;
  }

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  return {program, texture, framebuffer, corner: gl.getAttribLocation(program, 'corner'),
    sampler: gl.getUniformLocation(program, 'atmosphere')};
}

function createAtmosphere(gl) {
  const program = createProgram(gl, atmosphereVertexSource, atmosphereFragmentSource);
  if (!program) return null;

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  const corner = gl.getAttribLocation(program, 'corner');
  const phase = gl.getUniformLocation(program, 'phase');
  const aspect = gl.getUniformLocation(program, 'aspect');
  const viewpoint = gl.getUniformLocation(program, 'viewpoint');
  const tilt = gl.getUniformLocation(program, 'tilt');
  let target;
  let targetWidth = 0;
  let targetHeight = 0;
  let reduced = false;

  function resize(width, height) {
    reduced = false;
    // The extra pass saves little on small canvases.
    if (width * height < 160_000) return;
    if (target === undefined) {
      try { target = createAtmosphereTarget(gl); } catch { target = null; }
    }
    if (!target) return;

    const w = Math.max(1, Math.round(width * .68));
    const h = Math.max(1, Math.round(height * .68));
    if (w !== targetWidth || h !== targetHeight) {
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      const complete = gl.getError() === gl.NO_ERROR &&
        gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!complete) {
        gl.deleteTexture(target.texture);
        gl.deleteFramebuffer(target.framebuffer);
        gl.deleteProgram(target.program);
        target = null;
        return;
      }
      targetWidth = w;
      targetHeight = h;
    }
    reduced = true;
  }

  function drawTriangle(attribute) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(attribute);
  }

  function draw(cycle, width, height, view, pitch, yaw) {
    gl.disable(gl.BLEND);
    if (reduced) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      gl.viewport(0, 0, targetWidth, targetHeight);
    }
    gl.useProgram(program);
    gl.uniform1f(phase, cycle);
    gl.uniform1f(aspect, width / height);
    gl.uniform2f(viewpoint, view.x, view.y);
    gl.uniform2f(tilt, pitch, yaw);
    drawTriangle(corner);
    if (!reduced) return;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(target.program);
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.uniform1i(target.sampler, 0);
    drawTriangle(target.corner);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  return {draw, resize};
}

function createPortal(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl || gl.isContextLost()) return null;

  const program = createProgram(gl, vertexSource, fragmentSource);
  if (!program) return null;

  const vertices = makePortal();
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

  const point = gl.getAttribLocation(program, 'point');
  const detail = gl.getAttribLocation(program, 'detail');
  const fit = gl.getUniformLocation(program, 'fit');
  const time = gl.getUniformLocation(program, 'time');
  const orientation = gl.getUniformLocation(program, 'orientation');
  const sweepDirection = gl.getUniformLocation(program, 'sweepDirection');
  const atmosphere = createAtmosphere(gl);
  let scale = 1;

  gl.clearColor(0, 0, 0, 0);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function draw(elapsed, view) {
    const { width, height } = canvas;
    const phase = (elapsed % 16) * turn / 16;
    const pitch = .54 + .24 * Math.sin(phase) + view.y * .32;
    const yaw = -.25 + .29 * Math.cos(phase + .7) + view.x * .36;
    if (atmosphere) atmosphere.draw(phase, width, height, view, pitch, yaw);
    else gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(point);
    gl.enableVertexAttribArray(detail);
    gl.vertexAttribPointer(point, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(detail, 3, gl.FLOAT, false, 24, 12);
    gl.uniform2f(fit, scale / width, scale / height);
    gl.uniform4f(orientation, Math.cos(pitch), Math.sin(pitch), Math.cos(yaw), Math.sin(yaw));
    gl.uniform2f(sweepDirection, Math.cos(phase * 2), Math.sin(phase * 2));
    gl.uniform1f(time, elapsed);
    gl.drawArrays(gl.LINES, 0, vertices.length / 6);
    gl.disableVertexAttribArray(point);
    gl.disableVertexAttribArray(detail);
  }

  function resize(elapsed, view) {
    const { width, height } = canvas.getBoundingClientRect();
    const density = Math.min(window.devicePixelRatio || 1, 1.35, 1280 / Math.max(width, 1));
    canvas.width = Math.max(1, Math.round(width * density));
    canvas.height = Math.max(1, Math.round(height * density));
    gl.viewport(0, 0, canvas.width, canvas.height);
    atmosphere?.resize(canvas.width, canvas.height);
    scale = Math.min(canvas.width, canvas.height) * 0.565;
    draw(elapsed, view);
  }

  return { draw, resize, hasAtmosphere: Boolean(atmosphere) };
}

function mountHero(art) {
  const hero = art.parentElement;
  const canvas = art.querySelector('canvas');
  const toggle = hero.querySelector('.orbital-toggle');
  const inspector = document.querySelector('.model-inspector');
  const motion = createMotionPreference('portal');
  const watchVisibility = 'IntersectionObserver' in window;
  const canResize = 'ResizeObserver' in window;
  let artVisible = !watchVisibility;
  let canvasVisible = !watchVisibility;
  let portal = null;
  let attempted = !canResize;
  let sizeObserver;
  let resizePending = false;
  let frame = 0;
  let lastTime = null;
  let elapsed = 0;
  const view = {x: 0, y: 0};
  const target = {x: 0, y: 0};
  let touch = null;

  function clearTouch() {
    if (!touch) return;
    touch = null;
    target.x = 0;
  }

  function animate(now) {
    if (!attempted) preparePortal();
    if (!portal) {
      frame = 0;
      return;
    }
    const seconds = lastTime === null ? 0 : Math.min(now - lastTime, 50) / 1000;
    elapsed += seconds;
    lastTime = now;
    const easing = 1 - Math.exp(-seconds * 6);
    view.x += (target.x - view.x) * easing;
    view.y += (target.y - view.y) * easing;
    portal.draw(elapsed, view);
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    const paused = motion.paused;
    const canDisplay = !document.hidden && !inspector?.open;
    const portalVisible = canvasVisible && canDisplay;
    art.classList.toggle('is-moving', !paused && artVisible && canDisplay);
    art.classList.toggle('is-poster-in-view', canvasVisible);
    art.classList.toggle('has-atmosphere', canvasVisible && Boolean(portal?.hasAtmosphere));
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-pressed', String(!paused));
    toggle.title = paused ? 'Запустить анимацию первого экрана' : 'Приостановить анимацию первого экрана';
    if (portalVisible && portal && resizePending) {
      resizePending = false;
      portal.resize(elapsed, view);
    }
    if (!paused && portalVisible && (portal || !attempted)) {
      if (!frame) frame = requestAnimationFrame(animate);
    } else {
      clearTouch();
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = null;
    }
  }

  function preparePortal() {
    attempted = true;
    try { portal = createPortal(canvas); } catch { return; }
    if (!portal) return;
    sizeObserver ??= new ResizeObserver(() => {
      resizePending = true;
      sync();
    });
    sizeObserver.observe(canvas);
    resizePending = false;
    portal.resize(elapsed, view);
    art.classList.add('is-rendered');
    art.classList.toggle('has-atmosphere', portal.hasAtmosphere);
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    attempted = true;
    portal = null;
    sizeObserver?.disconnect();
    art.classList.remove('is-rendered', 'has-atmosphere');
    sync();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    attempted = !canResize;
    sync();
  });
  hero.addEventListener('pointerdown', event => {
    if (!portal || motion.paused || event.pointerType !== 'touch') return;
    if (!event.isPrimary) {
      clearTouch();
      return;
    }
    if (event.target.closest('a, button')) return;
    const {left, right, top, bottom} = canvas.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) return;
    touch = {id: event.pointerId, x: event.clientX};
    target.y = 0;
  }, {passive: true});
  hero.addEventListener('pointermove', event => {
    if (!portal) return;
    if (event.pointerType === 'touch' && event.pointerId === touch?.id) {
      target.x = Math.max(-.5, Math.min(.5, (event.clientX - touch.x) / 145));
      return;
    }
    if (event.pointerType !== 'mouse') return;
    const {left, top, width, height} = hero.getBoundingClientRect();
    target.x = (event.clientX - left) / width - 0.5;
    target.y = (event.clientY - top) / height - 0.5;
  }, {passive: true});
  function releaseTouch(event) {
    if (event.pointerId === touch?.id) clearTouch();
  }
  hero.addEventListener('pointerup', releaseTouch);
  hero.addEventListener('pointercancel', releaseTouch);
  hero.addEventListener('pointerleave', () => {
    target.x = target.y = 0;
  });
  if (watchVisibility) {
    const viewObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === canvas) canvasVisible = entry.isIntersecting;
        else artVisible = entry.isIntersecting;
      }
      sync();
    });
    viewObserver.observe(art);
    viewObserver.observe(canvas);
  }
  document.addEventListener('visibilitychange', sync);
  if (inspector) {
    const dialogObserver = new MutationObserver(sync);
    dialogObserver.observe(inspector, {attributes: true, attributeFilter: ['open']});
  }
  motion.onSystemChange(sync);
  toggle.addEventListener('click', () => {
    motion.toggle();
    sync();
  });
  toggle.hidden = false;
  sync();
}

const art = document.querySelector('.hero-art');
if (art) mountHero(art);
