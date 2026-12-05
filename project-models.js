import * as THREE from './vendor/three.module.min.js';
import {createInspector} from './model-inspector.js?v=portfolio-103';
import {createMotionPreference} from './motion-preference.js?v=portfolio-14';

const geometries = new Map();

function sharedGeometry(key, create) {
  let geometry = geometries.get(key);
  if (!geometry) {
    geometry = create();
    geometries.set(key, geometry);
  }
  return geometry;
}

function surface(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: .47, metalness: .15, ...options });
}

function neon(color) {
  return surface(color, { emissive: color, emissiveIntensity: .4, roughness: .3 });
}

function place(parent, geometry, material, x = 0, y = 0, z = 0) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

function block(parent, width, height, depth, material, x = 0, y = 0, z = 0) {
  const geometry = sharedGeometry(`box:${width}:${height}:${depth}`,
    () => new THREE.BoxGeometry(width, height, depth));
  return place(parent, geometry, material, x, y, z);
}

function bevelGeometry(width, height, depth, radius) {
  return sharedGeometry(`bevel:${width}:${height}:${depth}:${radius}`, () => {
    const shape = new THREE.Shape();
    const left = -width / 2, right = width / 2;
    const bottom = -height / 2, top = height / 2;
    shape.moveTo(left + radius, bottom);
    shape.lineTo(right - radius, bottom);
    shape.quadraticCurveTo(right, bottom, right, bottom + radius);
    shape.lineTo(right, top - radius);
    shape.quadraticCurveTo(right, top, right - radius, top);
    shape.lineTo(left + radius, top);
    shape.quadraticCurveTo(left, top, left, top - radius);
    shape.lineTo(left, bottom + radius);
    shape.quadraticCurveTo(left, bottom, left + radius, bottom);
    const edge = Math.min(depth * .22, .038);
    const extruded = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: edge, bevelThickness: edge, curveSegments: 5,
    });
    return extruded.translate(0, 0, -depth / 2);
  });
}

function bevel(parent, width, height, depth, radius, material, x = 0, y = 0, z = 0) {
  return place(parent, bevelGeometry(width, height, depth, radius), material, x, y, z);
}

function globe(parent, radius, material, x = 0, y = 0, z = 0) {
  const geometry = sharedGeometry(`globe:${radius}`, () => new THREE.SphereGeometry(radius, 32, 20));
  return place(parent, geometry, material, x, y, z);
}

function cylinder(parent, radius, height, material, x = 0, y = 0, z = 0) {
  const geometry = sharedGeometry(`cylinder:${radius}:${height}`,
    () => new THREE.CylinderGeometry(radius, radius, height, 36));
  return place(parent, geometry, material, x, y, z);
}

function ring(parent, radius, thickness, material, x = 0, y = 0, z = 0) {
  const geometry = sharedGeometry(`ring:${radius}:${thickness}`, () => new THREE.TorusGeometry(radius, thickness, 8, 72));
  return place(parent, geometry, material, x, y, z);
}

function arc(parent, radius, thickness, start, sweep, material) {
  const geometry = sharedGeometry(`arc:${radius}:${thickness}:${sweep}`,
    () => new THREE.TorusGeometry(radius, thickness, 6, 28, sweep));
  const segment = place(parent, geometry, material);
  segment.rotation.z = start;
  return segment;
}

function group(parent, x = 0, y = 0, z = 0) {
  const child = new THREE.Group();
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}

function strut(parent, start, end, radius, material) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
  const direction = b.clone().sub(a);
  const rod = cylinder(parent, radius, direction.length(), material);
  rod.position.copy(a).lerp(b, .5);
  rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return rod;
}

function texture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function moon(root, lunarImage) {
  let seed = 32374;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function photoTexture(image) {
    const map = new THREE.Texture(image);
    map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;
    return map;
  }
  const photoReady = lunarImage?.naturalWidth || lunarImage?.width;
  const map = photoReady ? photoTexture(lunarImage) : texture(512, 256, (ctx, width, height) => {
    const base = ctx.createImageData(width, height);
    for (let i = 0; i < base.data.length; i += 4) {
      const x = (i / 4) % width, y = Math.floor(i / (4 * width));
      const haze = Math.sin(x * .031 + Math.sin(y * .057)) * Math.cos(y * .033) * 24;
      const shade = 163 + haze + random() * 47;
      base.data[i] = shade;
      base.data[i + 1] = shade * .94;
      base.data[i + 2] = shade * .98;
      base.data[i + 3] = 255;
    }
    ctx.putImageData(base, 0, 0);
    for (let i = 0; i < 81; i++) {
      const x = random() * width, y = random() * height, radius = 3 + 24 * random() ** 2.3;
      const crater = ctx.createRadialGradient(x - radius * .2, y - radius * .15, 0, x, y, radius);
      crater.addColorStop(0, '#3734409d');
      crater.addColorStop(.55, '#59505b5f');
      crater.addColorStop(.82, '#dfcadc75');
      crater.addColorStop(1, '#b3a0b300');
      ctx.fillStyle = crater;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  });
  const moonRadius = .89;
  const planet = place(root, new THREE.SphereGeometry(moonRadius, 80, 52),
    surface(0xf9e8e0, {map, bumpMap: map, bumpScale: .08, roughness: .85, metalness: .025}));
  if (lunarImage && !photoReady) {
    lunarImage.addEventListener('load', () => {
      // Three.js allocates fixed-size GPU storage on the first upload.
      const photo = photoTexture(lunarImage);
      planet.material.map = photo;
      planet.material.bumpMap = photo;
      map.dispose();
    }, {once: true});
  }
  const orbits = group(root);
  const gold = neon(0xffbd94), violet = neon(0xa6a6ff);
  const alloy = surface(0xbd9576, {metalness: .72, roughness: .28});
  const solar = surface(0x495fb6, {metalness: .35, roughness: .25});
  const orbitRadius = 1.32;
  const outerRadius = 1.50;
  const path = ring(orbits, orbitRadius, .009, gold);
  path.rotation.x = 1.17;
  const outer = group(orbits);
  outer.rotation.set(1.39, .17, .26);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    arc(outer, outerRadius, .010, angle + .09, .53, i % 3 === 0 ? gold : violet);
    arc(outer, outerRadius - .075, .006, angle + .62, .116, violet);
  }
  const satellite = group(path);
  bevel(satellite, .19, .147, .15, .025, alloy);
  block(satellite, .51, .03, .022, alloy);
  for (const side of [-1, 1]) {
    bevel(satellite, .19, .115, .028, .012, solar, side * .202);
    for (const face of [-.025, .025]) {
      for (const seam of [.167, .225]) block(satellite, .005, .106, .008, gold, side * seam, 0, face);
      block(satellite, .186, .004, .008, gold, side * .202, 0, face);
    }
  }
  strut(satellite, [0, .054, .043], [.033, .136, .098], .009, alloy);
  globe(satellite, .02, violet, .033, .136, .098);
  const dish = new THREE.LatheGeometry([
    new THREE.Vector2(0, -.021),
    new THREE.Vector2(.028, -.016),
    new THREE.Vector2(.055, .001),
    new THREE.Vector2(.078, .021),
  ], 32);
  place(satellite, dish, surface(0xe7c2a1, {metalness: .63, side: THREE.DoubleSide}), 0, 0, .132).rotation.x = Math.PI / 2;
  ring(satellite, .078, .008, alloy, 0, 0, .153);
  globe(satellite, .018, gold, 0, 0, .162);

  const linkStart = .18;
  const linkEnd = orbitRadius - moonRadius - .021;
  const linkMaterial = new THREE.MeshBasicMaterial({color: 0x8de8ff, transparent: true, depthWrite: false});
  const link = place(satellite, new THREE.CylinderGeometry(.018, .005, linkEnd - linkStart, 12),
    linkMaterial, 0, 0, (linkStart + linkEnd) / 2);
  link.rotation.x = Math.PI / 2;
  const packet = globe(satellite, .024, neon(0xc4f8ff), 0, 0, linkStart);
  const echoMaterial = new THREE.MeshBasicMaterial({color: 0xa5deff, transparent: true, depthWrite: false});
  const echo = ring(satellite, .077, .006, echoMaterial, 0, 0, linkEnd);
  const far = place(outer, new THREE.OctahedronGeometry(.061), violet);
  const tangent = new THREE.Vector3();
  const inward = new THREE.Vector3();
  const normal = new THREE.Vector3(0, 0, -1);
  const attitude = new THREE.Matrix4();
  return t => {
    const time = t % 36;
    const phase = time * Math.PI * 2 / 36;
    planet.rotation.y = 1.28 + phase;
    orbits.rotation.y = phase;
    const angle = 4 * phase + .25;
    const x = Math.cos(angle), y = Math.sin(angle);
    satellite.position.set(x * orbitRadius, y * orbitRadius, 0);
    tangent.set(-y, x, 0);
    inward.set(-x, -y, 0);
    satellite.quaternion.setFromRotationMatrix(attitude.makeBasis(tangent, normal, inward));

    const transmission = time / 3 % 1;
    const intensity = Math.sin(Math.PI * transmission) ** 2;
    const progress = THREE.MathUtils.smoothstep(transmission, .07, .93);
    packet.position.z = linkStart + (linkEnd - linkStart) * progress;
    packet.scale.setScalar(.23 + .77 * intensity);
    packet.visible = intensity > .015;
    linkMaterial.opacity = .12 + .29 * intensity;
    const arriving = Math.sin(Math.PI * THREE.MathUtils.smoothstep(transmission, .63, 1)) ** 2;
    echo.scale.setScalar(.56 + .72 * arriving);
    echoMaterial.opacity = .68 * arriving;
    echo.visible = arriving > .015;

    const farAngle = -3 * phase + 2;
    far.position.set(Math.cos(farAngle) * outerRadius, Math.sin(farAngle) * outerRadius, 0);
    far.rotation.z = phase * 6;
  };
}

function house(parent, x, y, z, wallColor, roofColor, size = 1, {glass = neon(0xffdcac), framedWindows = false} = {}) {
  const home = group(parent, x, y, z);
  const wall = surface(wallColor), roof = surface(roofColor);
  const door = surface(0x353846), stone = surface(0xc3b5a4);
  block(home, .82, .64, .72, wall, 0, .32);
  block(home, .86, .09, .76, stone, 0, .045);
  const gable = new THREE.Shape();
  gable.moveTo(-.5, 0);
  gable.lineTo(.5, 0);
  gable.lineTo(0, .39);
  gable.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(gable, {depth: .84, bevelEnabled: false});
  roofGeo.translate(0, 0, -.42);
  place(home, roofGeo, roof, 0, .64);
  for (const seam of [-.31, -.12, .08, .28]) {
    strut(home, [-.484,.663,seam], [0,1.04,seam], .011, roof);
    strut(home, [0,1.04,seam], [.484,.663,seam], .011, roof);
  }
  block(home, .13, .27, .13, wall, .239, .855, -.18);
  block(home, .16, .045, .16, stone, .239, 1.004, -.18);
  bevel(home, .20, .33, .038, .018, door, 0, .19, .381);
  block(home, .26, .07, .15, stone, 0, .039, .442);
  globe(home, .018, glass, .055, .185, .413);
  function addWindow(facade, offset) {
    block(facade, .177, .177, .028, door, offset, .435, .373);
    block(facade, .14, .14, .022, glass, offset, .435, .389);
    block(facade, .014, .14, .015, door, offset, .435, .405);
    block(facade, .14, .011, .015, door, offset, .435, .406);
    block(facade, .20, .022, .06, stone, offset, .343, .398);
  }
  for (const offset of [-.25, .25]) addWindow(home, offset);
  if (framedWindows) {
    const rear = group(home);
    rear.rotation.y = Math.PI;
    addWindow(rear, 0);
    for (const side of [-1, 1]) {
      const frame = group(home, side * .42, .435);
      frame.rotation.y = side * Math.PI / 2;
      block(frame, .23, .16, .018, door);
      block(frame, .192, .126, .012, glass, 0, 0, .014);
      block(frame, .012, .126, .009, door, 0, 0, .023);
    }
  } else {
    block(home, .03, .18, .26, glass, .421, .4, .02);
  }
  home.scale.setScalar(size);
  return home;
}

function neighbors(root) {
  const neighborhood = group(root, 0, .28);
  const platform = cylinder(neighborhood, 1.46, .12, surface(0x204339), 0, -.57);
  platform.scale.z = .75;
  const trim = ring(neighborhood, 1.457, .014, surface(0x76ad98, {metalness: .37}), 0, -.552);
  trim.rotation.x = Math.PI / 2;
  trim.scale.y = .75;
  const windows = [neon(0xffdfac), neon(0xffbd86)];
  const homes = [
    house(neighborhood, -.66, -.51, .14, 0x87c5a9, 0x276e5c, 1, {glass: windows[0], framedWindows: true}),
    house(neighborhood, .65, -.51, -.12, 0xe3a980, 0xb06051, 1, {glass: windows[1], framedWindows: true}),
  ];
  homes[0].rotation.y = -.22;
  homes[1].rotation.y = .27;

  const leaves = new THREE.IcosahedronGeometry(.14, 1);
  const bark = surface(0x594337);
  const foliage = surface(0x509d6f);
  for (const [x, z, size] of [[-1.13,-.34,1], [1.13,.45,.84]]) {
    const tree = group(neighborhood, x, -.51, z);
    cylinder(tree, .022, .21, bark, 0, .105);
    const canopy = place(tree, leaves, foliage, 0, .25);
    canopy.scale.y = 1.24;
    tree.scale.setScalar(size);
  }

  const routePoints = [new THREE.Vector3(-.756, -.488, .604), new THREE.Vector3(-.24, -.488, .82),
    new THREE.Vector3(.30, -.488, .72), new THREE.Vector3(.773, -.488, .354)];
  const route = new THREE.CatmullRomCurve3(routePoints);
  place(neighborhood, new THREE.TubeGeometry(route, 32, .022, 8), surface(0x5a9a85));
  const indicator = group(neighborhood);
  const light = neon(0xffd19a);
  const halo = ring(indicator, .091, .011, light, 0, .037);
  halo.rotation.x = Math.PI / 2;
  const beacon = place(indicator, new THREE.OctahedronGeometry(.074), light, 0, .122);
  const trailLight = neon(0x8af7c4);
  const trail = Array.from({length: 5}, (_, i) => {
    const point = globe(neighborhood, .036, trailLight);
    point.scale.setScalar(1 - i * .125);
    return point;
  });
  return t => {
    const phase = t * .9;
    const fraction = .5 + .5 * Math.sin(phase);
    route.getPointAt(fraction, indicator.position);
    beacon.rotation.y = phase * 2;
    beacon.position.y = .122 + .018 * Math.cos(phase * 2);
    light.emissiveIntensity = .66 + .32 * Math.sin(phase) ** 2;
    windows[0].emissiveIntensity = .23 + .88 * (1 - fraction) ** 5;
    windows[1].emissiveIntensity = .23 + .88 * fraction ** 5;
    trail.forEach((point, i) => {
      const position = .5 + .5 * Math.sin(phase - (i + 1) * .15);
      route.getPointAt(position, point.position);
      point.position.y += .048;
    });
  };
}

function keyboard(root) {
  const body = group(root, 0, -.2);
  body.rotation.x = -Math.PI / 2;
  bevel(body, 2.28, 1.5, .20, .15, surface(0x3a2d46, {metalness: .55, roughness: .30}));
  bevel(body, 2.15, 1.35, .030, .105, surface(0x1d1928), 0, 0, .116);
  const ink = surface(0x3a263e), silver = surface(0xbdb7cd, {metalness: .67});
  const base = surface(0x27202f, {roughness: .72});
  const rubber = surface(0x17131b, {metalness: 0, roughness: .84});
  bevel(body, 2.11, 1.33, .032, .12, base, 0, 0, -.14);
  for (const x of [-.75, .75]) {
    for (const y of [-.46, .46]) bevel(body, .26, .19, .03, .045, rubber, x, y, -.165);
    cylinder(body, .034, .018, base, x, .787, -.012);
  }
  block(body, .28, .025, .077, silver, -.41, .789, -.012);
  block(body, .192, .01, .032, rubber, -.41, .806, -.012);
  const led = neon(0xf6a678);
  const colors = [surface(0xdecbe3), surface(0xffbd84), surface(0x977eb6)];
  const letters = ['Q','W','E','R','A','S','D','F','Z','X','C','V'];
  const keyHeight = .268;
  const keys = letters.map((letter, i) => {
    const key = group(body, (i % 4 - 1.5) * .49, (1 - Math.floor(i / 4)) * .4, keyHeight);
    const material = colors[i === 5 ? 1 : i < 8 ? 0 : 2].clone();
    material.emissive.setHex(i === 5 ? 0xff9d59 : 0xc4a6ff);
    material.emissiveIntensity = 0;
    block(body, .13, .13, .12, i === 5 ? led : silver, key.position.x, key.position.y, .17);
    bevel(key, .40, .325, .11, .045, material);
    bevel(key, .33, .264, .044, .035, material, 0, 0, .062);
    const map = texture(64, 64, (ctx, w, h) => {
      ctx.fillStyle = '#261a2d';
      ctx.font = '700 46px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(letter, w / 2, h / 2 + 2);
    });
    place(key, new THREE.PlaneGeometry(.21, .21), new THREE.MeshBasicMaterial({
      map, transparent: true, depthWrite: false,
    }), 0, 0, .094);
    return {key, material};
  });
  const meters = Array.from({length: 5}, (_, i) => block(body, .09, .015, .017, led, (i - 2) * .16, -.631, .14));
  block(body, .31, .02, .012, ink, .76, -.631, .132);
  const underglow = surface(0x57395b, {emissive: 0xb286e8, emissiveIntensity: .37});
  bevel(body, 1.81, .027, .022, .008, underglow, -.04, -.745, -.046);
  for (const side of [-1, 1]) block(body, .039, .63, .025, underglow, side * 1.143, .02, -.047);
  return t => {
    const beat = t / .18;
    const active = Math.floor(beat) % keys.length;
    const press = Math.sin(Math.PI * (beat % 1)) ** 2;
    keys.forEach(({key, material}, i) => {
      const pressure = i === active ? press : 0;
      key.position.z = keyHeight - pressure * .043;
      material.emissiveIntensity = pressure * .22;
    });
    meters.forEach((meter, i) => { meter.scale.x = .45 + .55 * (1 + Math.sin(t * 2.4 - i * .64)) / 2; });
    underglow.emissiveIntensity = .28 + .24 * (1 + Math.sin(t * 2)) / 2;
  };
}

function drone(root) {
  const chassis = group(root, 0, .18);
  const aluminum = surface(0xb9d5e6, {metalness: .52, roughness: .32});
  const dark = surface(0x202d40, {metalness: .38, roughness: .43});
  const blue = neon(0x5ecbff), orange = neon(0xff925b);
  const top = group(chassis);
  top.rotation.x = -Math.PI / 2;
  bevel(top, .78, 1.01, .18, .22, dark);
  bevel(top, .72, .88, .086, .188, aluminum, 0, -.035, .115);
  bevel(top, .30, .41, .012, .055, dark, 0, .015, .172);
  for (const x of [-.23, .23]) {
    for (let i = 0; i < 3; i++) block(top, .10, .015, .008, dark, x, .125 - i * .065, .167);
    block(top, .038, .15, .011, orange, x, -.29, .172);
  }
  const cameraHead = group(chassis, 0, -.067, .51);
  bevel(cameraHead, .35, .27, .19, .055, dark);
  const lens = cylinder(cameraHead, .102, .095, aluminum, 0, -.015, .112);
  lens.rotation.x = Math.PI / 2;
  const iris = globe(cameraHead, .075, surface(0x354fb2, {metalness:.45, roughness:.13}), 0, -.015, .165);
  iris.scale.z = .36;
  ring(cameraHead, .075, .010, blue, 0, -.015, .165);

  const parcel = group(chassis, 0, -.319, .096);
  const cardboard = surface(0xc38d52, {roughness: .86, metalness: 0});
  bevel(parcel, .51, .22, .38, .025, cardboard);
  for (const x of [-.16, .16]) {
    block(parcel, .048, .30, .47, dark, x);
    strut(chassis, [x, -.105, .096], [x, -.20, .096], .023, aluminum);
  }
  const parcelLabel = texture(128, 72, (ctx, width, height) => {
    ctx.fillStyle = '#fff0d9';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#232939';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Q’fly', 9, 31);
    for (const [x, bar] of [[11, 3], [17, 5], [26, 2], [31, 4], [40, 3], [48, 6], [58, 2], [65, 5]]) {
      ctx.fillRect(x, 43, bar, 19);
    }
    ctx.fillRect(93, 12, 23, 3);
    ctx.fillRect(111, 12, 4, 19);
  });
  const labelMaterial = surface(0xffffff, {map: parcelLabel, roughness: .91});
  const labelFace = new THREE.PlaneGeometry(.208, .117);
  place(parcel, labelFace, labelMaterial, 0, 0, .233);
  place(parcel, labelFace, labelMaterial, .298, 0, 0).rotation.y = Math.PI / 2;

  const skidY = -.458, skidRadius = .029;
  for (const side of [-1, 1]) {
    const x = side * .295;
    const foot = side * .348;
    strut(chassis, [x, -.08, -.35], [foot, skidY, -.28], skidRadius, dark);
    strut(chassis, [x, -.08, .23], [foot, skidY, .30], skidRadius, dark);
    strut(chassis, [foot, skidY, -.35], [foot, skidY, .375], skidRadius, aluminum);
    block(chassis, .088, .035, .14, dark, foot, -.464, -.27);
    block(chassis, .088, .035, .14, dark, foot, -.464, .30);
  }
  const rotors = [];
  for (const x of [-.9, .9]) {
    for (const z of [-.65, .65]) {
      strut(chassis, [x * .30, -.025, z * .44], [x, .017, z], .061, dark);
      strut(chassis, [x * .42, .041, z * .56], [x * .87, .058, z * .91], .023, aluminum);
      cylinder(chassis, .132, .17, aluminum, x, .02, z);
      const guard = ring(chassis, .274, .023, dark, x, .145, z);
      guard.rotation.x = Math.PI / 2;
      strut(chassis, [x, .018, z], [x * 1.28, .145, z], .024, dark);
      globe(chassis, .037, z > 0 ? blue : orange, x * 1.28, .148, z);
      const rotor = group(chassis, x, .149, z);
      for (let n = 0; n < 3; n++) {
        const rootBlade = group(rotor);
        rootBlade.rotation.y = n * Math.PI * 2 / 3;
        const blade = bevel(rootBlade, .191, .07, .019, .026, n === 0 ? blue : aluminum, .145, 0);
        blade.rotation.set(-Math.PI / 2 - .22, -.1, 0);
      }
      cylinder(rotor, .063, .073, dark, 0, .027);
      cylinder(rotor, .039, .013, aluminum, 0, .068);
      rotors.push({rotor, direction: Math.sign(x * z)});
    }
  }
  const landing = group(root, 0, -.62);
  landing.rotation.x = Math.PI / 2;
  ring(landing, 1.04, .008, blue);
  for (let i = 0; i < 4; i++) arc(landing, 1.15, .019, i * Math.PI / 2 + .22, .48, i === 1 ? orange : blue);

  const deckY = -.618;
  const landedY = deckY - skidY + skidRadius;
  const deck = group(root, 0, deckY);
  const deckMetal = surface(0x53627e, {metalness: .48, roughness: .39});
  const deckPaint = surface(0xb4bfca, {metalness: .08, roughness: .79});
  const guide = neon(0x74d5ff);
  place(deck, new THREE.CylinderGeometry(.76, .79, .066, 8), dark, 0, -.033);
  place(deck, new THREE.CylinderGeometry(.775, .775, .013, 8), deckMetal, 0, -.047);
  place(deck, new THREE.RingGeometry(.655, .671, 48), deckPaint, 0, .001).rotation.x = -Math.PI / 2;
  const shadowMap = texture(64, 64, (ctx, width, height) => {
    const shade = ctx.createRadialGradient(32, 32, 3, 32, 32, 31);
    shade.addColorStop(0, '#000');
    shade.addColorStop(.45, '#000b');
    shade.addColorStop(1, '#0000');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  });
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map: shadowMap, transparent: true, depthWrite: false,
  });
  const shadow = place(deck, new THREE.PlaneGeometry(.91, .66), shadowMaterial, 0, .002);
  shadow.rotation.x = -Math.PI / 2;
  for (const x of [-.31, .31]) {
    for (const z of [-.43, .43]) {
      block(deck, .152, .007, .023, deckPaint, x, .004, z);
      block(deck, .023, .007, .108, deckPaint, x * 1.21, .004, z * .88);
    }
  }
  for (const z of [-.58, .58]) block(deck, .10, .012, .034, guide, 0, .004, z);

  return t => {
    const cycle = t % 8;
    const phase = cycle * Math.PI / 4;
    const descent = THREE.MathUtils.smoothstep(cycle, 1.35, 3.7);
    const ascent = THREE.MathUtils.smoothstep(cycle, 4.7, 7.3);
    const airborne = 1 - descent + ascent;
    chassis.position.y = landedY + airborne * (.32 + Math.sin(phase) * .065);
    chassis.rotation.z = airborne * Math.sin(phase * 2) * .072;
    cameraHead.rotation.y = airborne * Math.sin(phase) * .23;
    landing.rotation.z = t * .18;
    shadow.scale.setScalar(1 + airborne * .28);
    shadowMaterial.opacity = .68 - airborne * .43;
    guide.emissiveIntensity = .34 + (1 - airborne) * (.36 + .21 * Math.cos(phase * 4));
    const rotorAngle = t * 14 + 8 * Math.sin(phase);
    rotors.forEach(({rotor, direction}, i) => { rotor.rotation.y = rotorAngle * direction + i * .72; });
  };
}

function shopDisplay() {
  const screenWidth = 224;
  const screenHeight = 416;
  const resolution = .875;
  const stages = [
    ['Каталог', 'В корзину'],
    ['Корзина', 'К самовывозу'],
    ['Самовывоз', 'Выбрать пункт'],
  ];
  const textureAtlas = texture(screenWidth * resolution, screenHeight * resolution * stages.length, ctx => {
    ctx.scale(resolution, resolution);
    const peach = '#ffae81', light = '#fff2e9', lilac = '#b9a9cb';
    function roundedRect(x, y, width, height, radius) {
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + width, y, x + width, y + height, radius);
      ctx.arcTo(x + width, y + height, x, y + height, radius);
      ctx.arcTo(x, y + height, x, y, radius);
      ctx.arcTo(x, y, x + width, y, radius);
      ctx.closePath();
    }
    function card(x, y, width, height, radius, fill) {
      ctx.fillStyle = fill;
      roundedRect(x, y, width, height, radius);
      ctx.fill();
    }
    function label(value, x, y, size, fill) {
      ctx.font = `700 ${size}px system-ui, sans-serif`;
      ctx.fillStyle = fill;
      ctx.fillText(value, x, y);
    }
    function silhouette(x, y, angle, scale, fill) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(scale, scale);
      card(-30, -58, 60, 116, 9, fill);
      card(-23, -51, 24, 29, 6, '#2b2334');
      card(-19, -47, 8, 8, 4, '#b6c9db');
      card(-10, -37, 7, 7, 3.5, '#ddc6bf');
      ctx.restore();
    }
    function pin(x, y, size) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      card(-16, -21, 32, 32, 16, peach);
      ctx.beginPath();
      ctx.moveTo(-11, 6);
      ctx.lineTo(11, 6);
      ctx.lineTo(0, 23);
      ctx.closePath();
      ctx.fill();
      card(-5, -10, 10, 10, 5, '#493044');
      ctx.restore();
    }

    const contents = [
      () => {
        const gradient = ctx.createLinearGradient(8, 90, 214, 290);
        gradient.addColorStop(0, '#ffd5a4');
        gradient.addColorStop(1, '#ed8b73');
        card(8, 92, 208, 204, 19, gradient);
        silhouette(137, 170, .18, .98, '#9eaac5');
        silhouette(91, 177, -.18, 1.09, '#6a4d7f');
        label('Смартфоны', 24, 274, 25, '#291d30');
      },
      () => {
        card(8, 92, 208, 94, 17, '#392d49');
        silhouette(39, 137, -.13, .51, '#8d7aac');
        label('Смартфон', 70, 136, 24, light);
        label('1 шт.', 70, 163, 18, lilac);
        card(8, 199, 208, 97, 17, '#302741');
        pin(38, 245, .7);
        label('Самовывоз', 66, 252, 22, light);
      },
      () => {
        ctx.save();
        roundedRect(8, 92, 208, 204, 19);
        ctx.clip();
        card(8, 92, 208, 204, 19, '#395857');
        const parks = [[12,95,47,52],[78,107,51,33],[163,106,51,47],
          [25,174,50,50],[132,202,62,41],[51,252,43,38],[164,257,51,36]];
        for (const [x,y,w,h] of parks) card(x, y, w, h, 6, '#547761');
        ctx.strokeStyle = '#233e4d';
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.moveTo(130, 90);
        ctx.bezierCurveTo(44, 164, 159, 222, 80, 301);
        ctx.stroke();
        ctx.strokeStyle = '#9ea99a';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(8, 169);
        ctx.lineTo(105, 150);
        ctx.lineTo(219, 188);
        ctx.moveTo(176, 94);
        ctx.lineTo(144, 218);
        ctx.lineTo(149, 298);
        ctx.moveTo(10, 242);
        ctx.lineTo(216, 225);
        ctx.stroke();
        pin(153, 182, 1.33);
        pin(53, 233, .64);
        ctx.restore();
      },
    ];
    stages.forEach(([heading, action], index) => {
      ctx.save();
      ctx.translate(0, screenHeight * index);
      ctx.fillStyle = '#23192d';
      ctx.fillRect(0, 0, screenWidth, screenHeight);
      label('SmartShop', 9, 27, 21, peach);
      label(heading, 8, 72, 32, light);
      contents[index]();
      card(8, 316, 208, 52, 13, peach);
      ctx.textAlign = 'center';
      label(action, 112, 350, 22, '#291d30');
      ctx.textAlign = 'start';
      for (let step = 0; step < stages.length; step++) {
        card(84 + 22 * step, 395, 11, 5, 2.5, step === index ? peach : '#6e5b7d');
      }
      ctx.restore();
    });
  });
  textureAtlas.wrapT = THREE.RepeatWrapping;
  textureAtlas.repeat.y = 1 / stages.length;
  return textureAtlas;
}

function phone(parent, x, y, z, color, display, statusLight) {
  const device = group(parent, x, y, z);
  const caseMaterial = surface(color, {metalness: .65, roughness: .28});
  const bezel = surface(0x34354b);
  const screen = surface(0x241c2c, {roughness: .19, metalness: .28});
  bevel(device, .82, 1.5, .13, .13, caseMaterial);
  bevel(device, .751, 1.417, .035, .098, bezel, 0, 0, .082);
  bevel(device, .698, 1.36, .016, .086, screen, 0, 0, .111);
  place(device, sharedGeometry('shop-display', () => new THREE.PlaneGeometry(.642, 1.192)), display, 0, -.012, .126);
  bevel(device, .15, .021, .011, .009, bezel, 0, .617, .126);
  block(device, .27, .009, .007, bezel, 0, -.632, .126);
  for (const y of [.31,.16]) block(device, .025, .11, .029, caseMaterial, -.419, y, -.019);
  bevel(device, .26, .26, .038, .045, caseMaterial, -.208, .478, -.079);
  for (const [u, v] of [[-.265,.527],[-.155,.455]]) {
    ring(device, .041, .01, caseMaterial, u, v, -.117);
    globe(device, .032, screen, u, v, -.121);
  }
  globe(device, .017, neon(0xffdfac), -.151, .536, -.108);
  const emblem = surface(0xe9e4d5, {metalness: .3, roughness: .43});
  bevel(device, .20, .146, .014, .025, emblem, 0, -.09, -.099);
  const handle = arc(device, .048, .008, 0, Math.PI, emblem);
  handle.position.set(0, -.019, -.105);
  bevel(device, .138, .025, .012, .009, statusLight, 0, -.427, -.098);
  return device;
}

function shop(root) {
  const map = shopDisplay();
  const display = new THREE.MeshBasicMaterial({map, toneMapped: false});
  const statusLight = neon(0x8feac7);
  const front = phone(root, -.51, -.04, .23, 0xf1a16e, display, statusLight);
  const back = phone(root, .51, .13, -.28, 0x9db9cb, display, statusLight);
  front.rotation.z = .18;
  back.rotation.z = -.22;
  return t => {
    const phase = (t % 9.6) / 9.6;
    const stage = phase * 3;
    const progress = THREE.MathUtils.smoothstep(stage % 1, .83, 1);
    map.offset.y = (2 - Math.floor(stage) - progress) / 3;
    statusLight.emissiveIntensity = .13 + .48 * Math.sin(stage * Math.PI) ** 2;
    const sway = phase * Math.PI * 2;
    front.position.y = -.04 + Math.sin(sway) * .10;
    back.position.y = .13 + Math.sin(sway + 1.8) * .10;
    front.rotation.y = -.10 + Math.sin(sway) * .23;
    back.rotation.y = 2.68 - Math.sin(sway) * .20;
  };
}

function civicPipeline(root) {
  const stage = group(root);
  const alloy = surface(0x52628a, {metalness: .67, roughness: .31});
  const housing = surface(0x304564, {metalness: .39, roughness: .37});
  const glass = surface(0x222a45, {metalness: .28, roughness: .24});
  const rackAccent = neon(0x58c1bc);
  const inputSignal = neon(0x91ffeb), outputSignal = neon(0xdfc5ff);
  const violet = neon(0xab9aff);
  const rack = group(stage, -1.04, -.26, .13);
  const brackets = [-.235, .235];
  for (const x of brackets) {
    block(rack, .037, .68, .045, alloy, x, 0, -.175);
    block(rack, .037, .68, .045, alloy, x, 0, .175);
  }
  const slots = [-.211, 0, .211];
  const ventOffsets = [-.042, .023, .088, .153];
  const vents = new THREE.InstancedMesh(new THREE.BoxGeometry(.031, .014, .012), alloy,
    slots.length * ventOffsets.length * 2);
  const ventPosition = new THREE.Matrix4();
  let ventIndex = 0;
  const drives = slots.map(y => {
    bevel(rack, .56, .157, .44, .030, housing, 0, y);
    bevel(rack, .521, .024, .404, .01, alloy, 0, y + .086);
    const status = rackAccent.clone();
    for (const face of [-1, 1]) {
      block(rack, .050, .037, .012, status, -.172 * face, y, .263 * face);
      for (const x of ventOffsets) {
        vents.setMatrixAt(ventIndex++, ventPosition.makeTranslation(x, y, .263 * face));
      }
    }
    return status;
  });
  vents.instanceMatrix.needsUpdate = true;
  rack.add(vents);

  const engine = group(stage, -.04, .12, -.13);
  for (const y of [-.357, .357]) {
    bevel(engine, .57, .075, .47, .03, housing, 0, y);
    bevel(engine, .48, .028, .381, .01, alloy, 0, y * 1.15);
    block(engine, .255, .023, .013, violet, 0, y, .243);
  }
  for (const x of brackets) {
    strut(engine, [x, -.33, -.165], [x, .33, -.165], .019, alloy);
  }
  const chamber = surface(0xa6bffc, {
    transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide, roughness: .15,
  });
  bevel(engine, .49, .625, .399, .087, chamber);
  const kernelMaterial = surface(0x90caff, {
    metalness: .48, roughness: .23, flatShading: true, emissive: 0x725beb, emissiveIntensity: .52,
  });
  const kernel = place(engine, new THREE.OctahedronGeometry(.278), kernelMaterial);
  const field = ring(engine, .234, .012, violet);
  field.rotation.x = Math.PI / 2;

  const reader = group(stage, 1.00, .24, .06);
  reader.rotation.y = -.17;
  bevel(reader, .714, .876, .154, .066, housing);
  for (const face of [-1, 1]) {
    bevel(reader, .635, .797, .035, .055, face > 0 ? glass : alloy, 0, 0, .084 * face);
  }
  block(reader, .46, .016, .008, alloy, 0, .187, .109);
  const indicator = outputSignal.clone();
  for (const y of [.283, -.286]) block(reader, .054, .026, .010, indicator, -.205, y, .109);
  block(reader, .355, .018, .008, violet, .055, .282, .109);
  const rows = [.434, .385, .265].map((width, i) => {
    const y = .100 - .128 * i;
    bevel(reader, .470, .052, .011, .011, alloy, 0, y, .108);
    return {width, bar: bevel(reader, width, .036, .012, .01, outputSignal, 0, y, .124)};
  });
  for (const x of [-.132, 0, .132]) {
    block(reader, .017, .421, .013, rackAccent, x, -.04, -.109);
  }

  const pulseGeometry = new THREE.OctahedronGeometry(.052);
  const links = [
    {points: [[-.749, -.26, .13], [-.61, -.26, .13], [-.48, .08, -.13], [-.315, .08, -.13]],
      color: inputSignal, start: .38, spacing: .38, travel: 1.18},
    {points: [[.24, .235, -.13], [.39, .235, -.13], [.51, .264, .06], [.634, .264, .06]],
      color: outputSignal, start: 3.25, spacing: .52, travel: 1.02},
  ].map(({points, color, start, spacing, travel}) => {
    const path = new THREE.CatmullRomCurve3(points.map(position => new THREE.Vector3(...position)));
    const conduit = color.clone();
    conduit.color.multiplyScalar(.35);
    place(stage, new THREE.TubeGeometry(path, 28, .021, 8, false), conduit);
    for (const endpoint of [points[0], points.at(-1)]) {
      ring(stage, .042, .012, alloy, ...endpoint).rotation.y = Math.PI / 2;
    }
    const packets = Array.from({length: 3}, () => place(stage, pulseGeometry, color));
    return {path, conduit, packets, start, spacing, travel};
  });

  const cycle = 8;
  const [intake, stream] = links;
  const firstReply = stream.start + stream.travel;
  const {smoothstep} = THREE.MathUtils;
  return t => {
    const time = t % cycle;
    const phase = time * Math.PI * 2 / cycle;
    stage.rotation.set(.045 + .092 * Math.sin(phase), .145 * Math.sin(phase), .04 * Math.cos(phase));
    kernel.rotation.set(.28 + phase * 2, phase, .26);
    field.rotation.x = Math.PI / 2 + .19 * Math.sin(phase * 2);
    const processing = smoothstep(time, 1.15, 2.36) * (1 - smoothstep(time, 4.78, 5.6));
    kernelMaterial.emissiveIntensity = .38 + 1.1 * processing;
    drives.forEach((led, i) => {
      const requestTime = intake.start + i * intake.spacing;
      const read = smoothstep(time, requestTime - .24, requestTime + .04)
        * (1 - smoothstep(time, requestTime + .04, requestTime + .36));
      led.emissiveIntensity = .20 + 1.18 * read;
    });
    links.forEach(({path, conduit, packets, start, spacing, travel}) => {
      let activity = 0;
      packets.forEach((packet, i) => {
        const progress = THREE.MathUtils.clamp((time - start - i * spacing) / travel, 0, 1);
        const pulse = Math.sin(Math.PI * progress);
        packet.visible = pulse > .015;
        packet.scale.setScalar(.49 + .64 * pulse);
        packet.rotation.set(phase * 3, phase * 4 + i, phase);
        path.getPointAt(progress, packet.position);
        activity = Math.max(activity, pulse);
      });
      conduit.emissiveIntensity = .26 + .53 * activity;
    });
    const clearing = smoothstep(time, 6.85, 7.70);
    indicator.emissiveIntensity = .31 + .78 * smoothstep(time, firstReply - .12, firstReply + .1) * (1 - clearing);
    rows.forEach(({bar, width}, i) => {
      const arrival = firstReply + i * stream.spacing;
      const reveal = smoothstep(time, arrival - .04, arrival + .35) * (1 - clearing);
      bar.visible = reveal > .012;
      bar.scale.x = reveal;
      bar.position.x = -.210 + width * reveal / 2;
    });
  };
}

function kindergarten(root) {
  const yard = group(root, 0, .23);
  const mint = surface(0x65a980), red = surface(0xe28471), yellow = surface(0xf4bc6b);
  const steel = surface(0x486b7d, {metalness: .4});
  const garden = cylinder(yard, 1.42, .12, mint, 0, -.56);
  garden.scale.z = .78;
  const facade = house(yard, .32, -.5, -.30, 0xf2c794, 0xbe685c, 1.08, {framedWindows: true});
  facade.scale.x *= 1.17;
  house(yard, -.52, -.5, -.44, 0xe8b2a0, 0x7c9eaa, .61, {framedWindows: true});
  const sign = texture(240, 54, ctx => {
    ctx.fillStyle = '#ffdfaa';
    ctx.fillRect(0, 0, 240, 54);
    ctx.fillStyle = '#725039';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '750 39px system-ui, sans-serif';
    ctx.fillText('Ақ-Бота', 120, 28);
  });
  bevel(facade, .49, .105, .026, .019, red, 0, .567, .376);
  place(facade, new THREE.PlaneGeometry(.44, .099), new THREE.MeshBasicMaterial({map: sign, toneMapped: false}), 0, .567, .400);

  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(.32, -.490, .208),
    new THREE.Vector3(.35, -.490, .41),
    new THREE.Vector3(.52, -.490, .67),
    new THREE.Vector3(.64, -.490, .81),
  ]);
  const paving = [new THREE.Color(0xd9b887), new THREE.Color(0xebcda1)];
  const pavers = new THREE.InstancedMesh(bevelGeometry(.178, .081, .016, .016), surface(0xffffff), 7);
  const transform = new THREE.Object3D();
  for (let i = 0; i < pavers.count; i++) {
    const step = (i + .5) / pavers.count;
    const point = path.getPointAt(step);
    const direction = path.getTangentAt(step);
    transform.position.copy(point);
    transform.rotation.set(-Math.PI / 2, Math.atan2(direction.x, direction.z), 0, 'YXZ');
    transform.updateMatrix();
    pavers.setMatrixAt(i, transform.matrix);
    pavers.setColorAt(i, paving[i % 2]);
  }
  pavers.instanceMatrix.needsUpdate = true;
  pavers.instanceColor.needsUpdate = true;
  yard.add(pavers);

  const fence = surface(0xb4875d);
  const posts = Array.from({length: 11}, (_, i) => {
    const angle = Math.PI * (1.14 + i * .072);
    return new THREE.Vector3(Math.cos(angle) * 1.26, 0, Math.sin(angle) * .96);
  });
  const stakes = new THREE.InstancedMesh(new THREE.BoxGeometry(.044, .139, .043), fence, posts.length);
  for (const [i, post] of posts.entries()) {
    transform.position.set(post.x, -.431, post.z);
    transform.rotation.set(0, Math.atan2(post.x, post.z), 0);
    transform.updateMatrix();
    stakes.setMatrixAt(i, transform.matrix);
  }
  stakes.instanceMatrix.needsUpdate = true;
  yard.add(stakes);
  for (const height of [-.456, -.401]) {
    const rail = new THREE.CatmullRomCurve3(posts.map(post => new THREE.Vector3(post.x, height, post.z)));
    place(yard, new THREE.TubeGeometry(rail, 28, .011, 6), fence);
  }

  const foliage = surface(0x4e966d);
  const crownGeometry = new THREE.IcosahedronGeometry(.17, 1);
  const crowns = [[-.93, .40], [.94, .39], [1.015, -.24]].map(([x, z]) => {
    cylinder(yard, .035, .30, fence, x, -.36, z);
    const crown = group(yard, x, -.29, z);
    place(crown, crownGeometry, foliage, 0, .126);
    globe(crown, .059, yellow, .055, .173, .10);
    return crown;
  });

  const sand = cylinder(yard, .337, .014, surface(paving[0]), -.46, -.496, .54);
  sand.scale.z = .69;
  const play = group(yard, -.46, -.49, .54);
  for (const x of [-.24,.24]) {
    strut(play,[x,0,.17],[x,.44,0],.03,red);
    strut(play,[x,0,-.17],[x,.44,0],.03,red);
    globe(play, .037, yellow, x, .445);
  }
  strut(play,[-.27,.44,0],[.27,.44,0],.027,steel);
  const swing = group(play,0,.44,0);
  for (const x of [-.098,.098]) strut(swing,[x,0,0],[x,-.30,0],.009,steel);
  block(swing,.235,.031,.103,yellow,0,-.31);
  return t => {
    const phase = t * 1.75;
    swing.rotation.x = Math.sin(phase) * .52;
    crowns.forEach((crown, i) => { crown.rotation.z = Math.sin(phase * .5 + i * 1.6) * .075; });
  };
}

function chat(root) {
  const pane = surface(0x493968, {metalness: .48, roughness: .29});
  const reply = surface(0x715789, {metalness: .27, roughness: .32});
  const trim = surface(0x8464aa, {metalness: .55, roughness: .31});
  const light = neon(0xc1a9ff), pink = neon(0xffa0c7);
  const request = group(root, -.50, .42, .07);
  const answer = group(root, .51, -.43, .12);
  bevel(request, 1.50, .62, .17, .145, pane);
  bevel(answer, 1.43, .59, .15, .135, reply);
  const requestPane = bevel(request, 1.32, .45, .015, .12, surface(0x2a233b), 0, 0, .125);
  const answerPane = bevel(answer, 1.26, .43, .016, .112, surface(0x392b4e), 0, 0, .110);
  const requestPlate = place(request, requestPane.geometry, trim, 0, 0, -.124);
  const answerPlate = place(answer, answerPane.geometry, trim, 0, 0, -.109);
  requestPlate.scale.set(.90, .71, 1);
  answerPlate.scale.set(.90, .71, 1);
  block(request, .54, .018, .008, light, -.02, -.076, -.137);
  block(answer, .54, .018, .008, pink, .02, -.076, -.123);
  const tip = block(request, .19, .19, .12, pane, -.45, -.27);
  tip.rotation.z = Math.PI / 4;
  const replyTip = block(answer, .17, .17, .11, reply, .45, -.254);
  replyTip.rotation.z = Math.PI / 4;

  const sender = light.clone();
  ring(request, .096, .011, sender, -.45, 0, .150);
  const senderHead = globe(request, .045, sender, -.45, .030, .150);
  senderHead.scale.setScalar(.69);
  block(request, .086, .035, .008, sender, -.45, -.038, .145);
  block(request, .74, .026, .009, sender, .126, .056, .148);
  block(request, .51, .022, .009, sender, .011, -.043, .148);

  ring(answer, .096, .011, pink, -.43, 0, .139);
  const avatar = place(answer, new THREE.OctahedronGeometry(.060), light, -.43, 0, .147);
  const dots = [-.10, .075, .25].map(x => globe(answer, .045, light, x, 0, .132));
  const lines = [.70, .61, .46].map((width, i) => ({
    width,
    bar: block(answer, width, .025, .009, i === 2 ? pink : light, 0, .087 - i * .086, .129),
  }));

  const history = group(root, .84, .51, -.27);
  const historyLight = pink.clone();
  bevel(history, .39, .39, .091, .073, pane);
  ring(history, .096, .011, historyLight, 0, 0, .075);
  block(history, .012, .072, .014, historyLight, 0, .026, .073);
  block(history, .052, .012, .014, historyLight, .021, -.009, .073);

  return t => {
    const time = t % 7.8;
    const phase = time * Math.PI * 2 / 7.8;
    request.position.y = .42 + Math.sin(phase) * .065;
    answer.position.y = -.43 + Math.sin(phase + .82) * .06;
    request.rotation.y = -.08 + Math.sin(phase) * .12;
    answer.rotation.y = .09 - Math.sin(phase) * .09;
    avatar.rotation.y = phase * 2;
    history.rotation.y = -.18 + Math.sin(phase) * .22;
    const sent = THREE.MathUtils.smoothstep(time, .05, .33) * (1 - THREE.MathUtils.smoothstep(time, .55, 1.20));
    sender.emissiveIntensity = .33 + .54 * sent;

    const typing = 1 - THREE.MathUtils.smoothstep(time, 2.05, 2.5)
      + THREE.MathUtils.smoothstep(time, 6.82, 7.8);
    dots.forEach((dot, i) => {
      dot.visible = typing > .015;
      dot.scale.setScalar(typing * (.78 + .24 * Math.sin(phase * 5 - i * 1.13)));
    });
    const clearing = THREE.MathUtils.smoothstep(time, 6.36, 7.40);
    lines.forEach(({bar, width}, i) => {
      const progress = THREE.MathUtils.smoothstep(time, 2.22 + i * .42, 2.83 + i * .42) * (1 - clearing);
      bar.visible = progress > .012;
      bar.scale.x = progress;
      bar.position.x = -.235 + width * progress / 2;
    });
    historyLight.emissiveIntensity = .23 + .76 * Math.exp(-(((time - 4.06) / .72) ** 2));
  };
}

function sql(root) {
  const turquoise = neon(0x68ecbf), dark = surface(0x233b38), lid = surface(0x88b9aa, {metalness: .67, roughness: .29});
  const disks = [];
  for (let i = 0; i < 3; i++) {
    const layer = group(root, -.72, -.48 + i * .31, .21);
    cylinder(layer, .46, .216, dark);
    cylinder(layer, .469, .032, lid, 0, .124);
    const signal = turquoise.clone();
    const band = ring(layer, .455, .015, signal, 0, -.063);
    band.rotation.x = Math.PI / 2;
    for (const angle of [-.32, 0, .32]) {
      const led = block(layer, .049, .023, .013, signal, Math.sin(angle) * .462, .025, Math.cos(angle) * .462);
      led.rotation.y = angle;
    }
    disks.push({layer, signal});
  }
  const top = disks.at(-1).layer;
  const dial = ring(top, .314, .008, dark, 0, .142);
  dial.rotation.x = Math.PI / 2;
  cylinder(top, .084, .013, dark, 0, .146);
  cylinder(top, .042, .008, turquoise, 0, .154);

  const panel = group(root, .57, .22, -.21);
  bevel(panel, 1.40, .96, .14, .081, lid);
  bevel(panel, 1.32, .887, .027, .063, dark, 0, 0, .083);
  const screenHeight = 240;
  const code = texture(384, screenHeight * 2, (ctx, width, height) => {
    ctx.fillStyle = '#112925';
    ctx.fillRect(0, 0, width, height);
    function header(y, title) {
      ctx.fillStyle = '#214039';
      ctx.fillRect(0, y, width, 38);
      ctx.fillStyle = '#76e4bd';
      for (const x of [19, 36, 53]) {
        ctx.beginPath();
        ctx.arc(x, y + 19, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#d6eee4';
      ctx.font = '700 19px system-ui, sans-serif';
      ctx.fillText(title, 79, y + 26);
    }
    header(0, 'SQL');
    ctx.font = '700 27px monospace';
    const query = [['SELECT', ' name'], ['FROM', ' products'], ['ORDER BY', ' price;']];
    query.forEach(([keyword, value], i) => {
      const y = 86 + i * 52;
      ctx.fillStyle = '#8af6c9';
      ctx.fillText(keyword, 22, y);
      ctx.fillStyle = '#ffe1b1';
      ctx.fillText(value, 22 + ctx.measureText(keyword).width, y);
    });
    header(screenHeight, 'Результат');
    ctx.fillStyle = '#6ec0a4';
    ctx.font = '700 17px monospace';
    ctx.fillText('NAME', 66, screenHeight + 66);
    for (const [i, name] of ['Orbit', 'Nova', 'Atlas'].entries()) {
      const y = screenHeight + 80 + i * 47;
      ctx.fillStyle = i % 2 ? '#24443d' : '#1b3933';
      ctx.fillRect(16, y, width - 32, 42);
      ctx.fillStyle = '#69bca3';
      ctx.font = '600 20px monospace';
      ctx.fillText(String(i + 1), 31, y + 28);
      ctx.fillStyle = '#f3f4df';
      ctx.font = '700 26px monospace';
      ctx.fillText(name, 66, y + 29);
    }
  });
  code.wrapT = THREE.RepeatWrapping;
  code.repeat.y = .5;
  place(panel, new THREE.PlaneGeometry(1.197, .748), new THREE.MeshBasicMaterial({map: code, toneMapped: false}), 0, 0, .106);
  const cursor = block(panel, .044, .012, .008, turquoise, -.50, -.301, .114);
  const panelSignal = turquoise.clone();
  block(panel, .124, .015, .009, panelSignal, .514, -.408, .107);
  return t => {
    const time = t % 8.4;
    const phase = time * Math.PI * 2 / 8.4;
    const result = THREE.MathUtils.smoothstep(time, 3.47, 4.02);
    const repeat = THREE.MathUtils.smoothstep(time, 7.77, 8.4);
    code.offset.y = .5 * (1 - result - repeat);
    cursor.visible = result === 0;
    cursor.scale.x = .65 + .35 * Math.cos(phase * 5) ** 2;
    panelSignal.emissiveIntensity = .22 + .63 * result * (1 - repeat);
    panel.rotation.y = -.08 + Math.sin(phase) * .13;
    disks.forEach(({layer, signal}, i) => {
      layer.position.y = -.48 + i * .31 + Math.sin(phase * 2 - i * .8) * .04;
      const pulse = (time - (2.43 + i * .42)) / .31;
      signal.emissiveIntensity = .25 + 1.08 * Math.exp(-(pulse ** 2));
    });
  };
}

function voice(root) {
  const gold = neon(0xffa976), cream = neon(0xffd4a0);
  const gunmetal = surface(0x3e2e32,{metalness:.52,roughness:.34});
  const copper = surface(0xb97857,{metalness:.72,roughness:.26});
  const inset = surface(0x271d22,{metalness:.36,roughness:.4});
  const pedestal = bevel(root, 2.56, .83, .10, .14, gunmetal, 0, -.55, -.08);
  pedestal.rotation.x = -Math.PI / 2;
  const trim = place(root, pedestal.geometry, copper, 0, -.509, -.08);
  trim.rotation.x = pedestal.rotation.x;
  trim.scale.set(.973, .916, .18);
  const deck = place(root, pedestal.geometry, inset, 0, -.498, -.08);
  deck.rotation.x = pedestal.rotation.x;
  deck.scale.set(.957, .867, .21);
  const stand = group(root, -.73, -.489, .042);
  cylinder(stand,.244,.048,copper,0,.023);
  cylinder(stand,.205,.027,gunmetal,0,.055);
  cylinder(stand,.076,.26,gunmetal,0,.177);
  const mic = group(stand,0,.69,0);
  place(mic,new THREE.CapsuleGeometry(.208,.52,8,24),copper);
  place(mic,new THREE.CapsuleGeometry(.17,.45,8,24),gunmetal,0,0,.045);
  for (let i = -4; i <= 4; i++) {
    const band = ring(mic,.205,.009,copper,0,i*.063,.018);
    band.rotation.x = Math.PI/2;
    band.scale.x = .88;
  }
  for (const x of [-.105, -.052, .052, .105]) {
    strut(mic, [x, -.23, .178], [x, .23, .178], .007, copper);
  }
  for (const side of [-1, 1]) {
    const x = side * .259;
    strut(stand,[x,.26,0],[x,.69,0],.028,copper);
    strut(stand,[side*.18,.69,0],[side*.288,.69,0],.045,copper);
    strut(stand,[side*.278,.69,0],[side*.298,.69,0],.030,gunmetal);
    strut(stand,[0,.245,0],[x,.26,0],.027,copper);
  }
  const light = gold.clone();
  block(mic,.037,.063,.015,light,0,-.281,.192);

  const dock = bevel(root, 1.49, .33, .055, .077, gunmetal, .46, -.455, -.15);
  dock.rotation.x = -Math.PI / 2;
  const rail = bevel(root, 1.36, .048, .016, .024, copper, .46, -.423, -.15);
  rail.rotation.x = -Math.PI / 2;
  const meter = place(root, rail.geometry, inset, .46, -.47, .193);
  meter.rotation.x = rail.rotation.x;
  meter.scale.set(.47, .77, 1.625);
  const signal = block(root,.60,.009,.017,light,.46,-.448,.193);
  cylinder(root,.058,.065,copper,.962,-.454,.176);
  cylinder(root,.046,.012,gunmetal,.962,-.417,.176);
  block(root,.008,.004,.027,cream,.962,-.409,.168);

  const barRadius = .028;
  const barBase = -.4115;
  const bars = [];
  for (let i = 0; i < 9; i++) {
    const x = -.18 + i * .16;
    const height = .22 + Math.cos((i - 4) * .29) ** 2 * .65;
    const material = (i % 3 === 1 ? cream : gold).clone();
    const capsule = place(root, new THREE.CapsuleGeometry(barRadius,height,5,12),material,x,0,-.15);
    bars.push({capsule, height: height + 2 * barRadius});
  }
  return t => {
    const phase = t * 2 * Math.PI / 5.6;
    const phrase = .12 + .88 * (.5 + .5 * Math.cos(phase - .46)) ** 2;
    mic.rotation.x = -.11 + Math.sin(phase) * .12;
    light.emissiveIntensity = .12 + phrase * .94;
    signal.scale.x = .09 + phrase * .91;
    signal.position.x = .16 + .3 * signal.scale.x;
    bars.forEach(({capsule, height}, i) => {
      const wave = .61 + .27 * Math.sin(phase * 3 - i * .56 + 2)
        + .12 * Math.sin(phase * 6 - i * .91);
      const level = .13 + .87 * phrase * wave;
      capsule.scale.y = level;
      capsule.position.y = barBase + height * level * .5;
      capsule.material.emissiveIntensity = .16 + level * 1.25;
    });
  };
}

function fields(root) {
  const field = group(root, 0, .17);
  const earth = surface(0x523b2d), edge = surface(0x866746, {metalness: .27, roughness: .44});
  const path = surface(0xb08d5b), metal = surface(0x476967, {metalness: .59, roughness: .35});
  const light = neon(0x80ffcf);
  const platform = group(field, 0, -.42);
  platform.rotation.x = -Math.PI / 2;
  bevel(platform, 2.44, 1.74, .13, .12, edge);
  bevel(platform, 2.31, 1.61, .045, .101, earth, 0, 0, -.061);
  bevel(platform, 2.35, 1.66, .073, .12, earth, 0, 0, .083);
  block(platform, 2.24, .085, .028, path, 0, 0, .125);
  block(platform, .084, 1.49, .027, path, 0, 0, .126);

  const zones = [
    {x: -.57, y: .39, bed: 0x41664c, leaf: 0x7eae69, grain: false},
    {x: .57, y: .39, bed: 0x88723b, leaf: 0xecc776, grain: true},
    {x: -.57, y: -.39, bed: 0x376551, leaf: 0x79c694, grain: false},
    {x: .57, y: -.39, bed: 0x6d5335, leaf: 0xd4ad63, grain: true},
  ];
  const cropMaterial = surface(0xffffff, {roughness: .79, metalness: .03});
  const rowsPerBed = 6, sproutsPerRow = 5;
  const rows = new THREE.InstancedMesh(new THREE.BoxGeometry(.050, .54, .017), cropMaterial,
    zones.length * rowsPerBed);
  const sprouts = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1), cropMaterial,
    rows.count * sproutsPerRow * 2);
  const pose = new THREE.Object3D();
  const color = new THREE.Color();
  let rowIndex = 0, sproutIndex = 0;
  const indicators = zones.map(({x, y, bed, leaf, grain}, plot) => {
    const soil = surface(bed, {emissive: 0x4b9868, emissiveIntensity: 0});
    bevel(platform, 1.02, .637, .038, .061, soil, x, y, .135);
    for (let row = 0; row < rowsPerBed; row++) {
      const lane = x + (row - (rowsPerBed - 1) / 2) * .153;
      pose.position.set(lane, y, .164);
      pose.scale.setScalar(1);
      pose.rotation.set(0, 0, 0);
      pose.updateMatrix();
      rows.setMatrixAt(rowIndex, pose.matrix);
      rows.setColorAt(rowIndex++, color.setHex(bed).multiplyScalar(.79 + (row % 3) * .073));
      for (let seed = 0; seed < sproutsPerRow; seed++) {
        const along = y + (seed - 2) * .108;
        const shift = .010 * Math.sin(plot + row * 3.3 + seed * 2.1);
        for (const side of [-1, 1]) {
          pose.position.set(lane + side * .017 + shift, along + side * .021, grain ? .195 : .180);
          pose.scale.set(grain ? .019 : .039, grain ? .022 : .025, grain ? .045 : .028);
          pose.rotation.set(grain ? side * .21 : .20, side * .28, side * .57 + shift * 19);
          pose.updateMatrix();
          sprouts.setMatrixAt(sproutIndex, pose.matrix);
          sprouts.setColorAt(sproutIndex++, color.setHex(leaf).multiplyScalar(.80 + ((plot + row + seed) % 4) * .103));
        }
      }
    }
    const lens = light.clone();
    lens.color.setHex(0x365b54);
    const post = group(platform, Math.sign(x) * 1.112, y, .135);
    cylinder(post, .046, .042, metal).rotation.x = Math.PI / 2;
    globe(post, .028, lens, 0, 0, .033);
    return {x, lens, soil};
  });
  for (const instances of [rows, sprouts]) {
    instances.instanceMatrix.needsUpdate = true;
    instances.instanceColor.needsUpdate = true;
    platform.add(instances);
  }

  const scanner = group(field);
  const glass = new THREE.MeshBasicMaterial({
    color: 0x88efc1, transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide,
  });
  const beam = place(scanner, new THREE.PlaneGeometry(1.53, .375), glass, 0, -.036);
  beam.rotation.y = Math.PI / 2;
  strut(scanner, [0, .159, -.765], [0, .159, .765], .020, metal);
  strut(scanner, [0, .146, -.745], [0, .146, .745], .010, light);
  const projection = light.clone();
  block(scanner, .026, .009, 1.46, projection, 0, -.237);
  const reading = place(scanner, new THREE.OctahedronGeometry(.043), light, 0, .169);
  for (const side of [-1, 1]) {
    const z = side * .765;
    strut(scanner, [0, -.238, z], [0, .151, z], .018, metal);
    bevel(scanner, .096, .058, .088, .018, metal, 0, .151, z);
    block(scanner, .062, .015, .013, light, 0, .153, z + .053 * side);
    block(scanner, .107, .043, .075, metal, 0, -.243, z);
    block(field, 2.19, .027, .039, metal, 0, -.270, z);
  }
  const {smoothstep} = THREE.MathUtils;
  return t => {
    const phase = t % 8 * Math.PI / 4;
    const speed = Math.abs(Math.sin(phase));
    scanner.position.x = -1.04 * Math.cos(phase);
    reading.position.z = .645 * Math.sin(phase * 2);
    reading.rotation.y = phase * 2;
    glass.opacity = .10 + .13 * speed;
    projection.emissiveIntensity = .27 + .72 * speed;
    for (const {x, lens, soil} of indicators) {
      const active = 1 - smoothstep(Math.abs(scanner.position.x - x), .14, .53);
      lens.emissiveIntensity = .085 + active * 1.30;
      soil.emissiveIntensity = active * .25;
    }
  };
}

function bookPaper() {
  return texture(256, 1024, (ctx, width) => {
    const captions = ['Конспект', 'Схема', 'Заметки', 'Обсуждение'];
    const inks = ['#673c67', '#5b4277', '#754556', '#505388'];
    for (let i = 0; i < captions.length; i++) {
      ctx.save();
      ctx.translate(0, i * 256);
      ctx.fillStyle = '#f5e6cc';
      ctx.fillRect(0, 0, width, 256);
      ctx.fillStyle = inks[i];
      ctx.font = '700 26px system-ui, sans-serif';
      ctx.fillText(captions[i], 23, 48);
      ctx.fillRect(24, 61, 207, 3);
      ctx.fillStyle = '#a28275';
      if (i === 0 || i === 2) {
        for (let line = 0; line < 7; line++) {
          const y = 87 + line * 21;
          if (i === 2) ctx.fillRect(25, y - 1, 6, 6);
          ctx.fillRect(i === 2 ? 42 : 25, y, 180 - (line % 3) * 18, 4);
        }
      } else if (i === 1) {
        ctx.fillStyle = '#e5d0bd';
        ctx.fillRect(24, 82, 208, 137);
        ctx.strokeStyle = inks[i];
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(62, 148);
        ctx.lineTo(126, 116);
        ctx.lineTo(194, 160);
        ctx.lineTo(126, 188);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = inks[i];
        for (const [x, y] of [[62, 148], [126, 116], [194, 160], [126, 188]]) {
          ctx.beginPath();
          ctx.arc(x, y, 11, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        for (const [x, y, size] of [[27, 83, 161], [66, 136, 161], [27, 189, 152]]) {
          ctx.fillStyle = '#d9cadb';
          ctx.fillRect(x, y, size, 37);
          ctx.fillStyle = inks[i];
          ctx.fillRect(x + 12, y + 10, size - 29, 4);
          ctx.fillRect(x + 12, y + 22, size - 56, 4);
        }
      }
      ctx.restore();
    }
  });
}

const bookPageColumns = 20;
const bookPageRows = 5;

function shapeBookPage(geometry, angle, reverse = false) {
  const positions = geometry.attributes.position;
  const rise = Math.sin(angle), lean = Math.cos(angle);
  const step = .92 / bookPageColumns;
  let x = 0, y = 0;
  // Integrate the slope from the spine so the sheet keeps its width as it curls.
  for (let column = 0; column <= bookPageColumns; column++) {
    const u = column / bookPageColumns;
    if (column > 0) {
      const middle = u - .5 / bookPageColumns;
      const tangent = angle + lean * (.33 * Math.cos(Math.PI * middle) - .038)
        + rise * .94 * (middle - .43);
      x += step * Math.cos(tangent);
      y += step * Math.sin(tangent);
    }
    const index = reverse ? bookPageColumns - column : column;
    for (let row = 0; row <= bookPageRows; row++) {
      const alongSpine = row / bookPageRows - .5;
      positions.setXYZ(row * (bookPageColumns + 1) + index,
        x, y + .035 * rise * u * alongSpine, alongSpine * 1.25);
    }
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
}

function bookFoil() {
  const tileWidth = 160;
  return texture(2 * tileWidth, 224, (ctx, width, height) => {
    for (const offset of [0, width / 2]) {
      ctx.save();
      ctx.translate(offset, 0);
      ctx.strokeStyle = '#d8a66dc9';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, tileWidth - 16, height - 16);
      ctx.strokeRect(14, 14, tileWidth - 28, height - 28);
      ctx.translate(tileWidth / 2, offset ? 105 : 86);
      ctx.strokeStyle = '#ffd5a1';
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.quadraticCurveTo(-12, -23, -30, -18);
      ctx.lineTo(-30, 14);
      ctx.quadraticCurveTo(-11, 9, 0, 20);
      ctx.quadraticCurveTo(11, 9, 30, 14);
      ctx.lineTo(30, -18);
      ctx.quadraticCurveTo(12, -23, 0, -13);
      ctx.lineTo(0, 20);
      ctx.stroke();
      ctx.fillStyle = '#ffe0b8';
      ctx.font = '700 21px serif';
      ctx.textAlign = 'center';
      if (offset === 0) ctx.fillText('BilimShare', 0, 59);
      ctx.fillRect(-18, offset ? 40 : 70, 36, 2);
      ctx.restore();
    }
  });
}

function book(root) {
  const plum = surface(0x5c396c, {metalness: .36, roughness: .36});
  const cream = surface(0xdcc7a1, {side: THREE.DoubleSide, roughness: .81});
  const spine = surface(0x926f80);
  const brass = surface(0xce9e70, {metalness: .55, roughness: .32});
  const ribbon = neon(0xd391ff);
  const paper = bookPaper();
  const foil = bookFoil();
  const stamp = new THREE.PlaneGeometry(.87, 1.24);
  function printedPage(index, reverse = false) {
    const map = paper.clone();
    map.repeat.set(reverse ? -1 : 1, .25);
    map.offset.set(reverse ? 1 : 0, .75 - index * .25);
    return surface(0xfff5e2, {map, side: reverse ? THREE.BackSide : THREE.FrontSide, roughness: .85});
  }
  const bind = cylinder(root, .107, 1.43, plum, 0, -.268);
  bind.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    cylinder(root, .1085, .022, brass, 0, -.268, side * .675).rotation.x = Math.PI / 2;
    const cover = bevel(root, .985, 1.389, .068, .067, plum, side * .49, -.305);
    cover.rotation.x = -Math.PI / 2;
    cover.rotation.z = side * .023;
    const map = foil.clone();
    map.repeat.x = .5;
    map.offset.x = side > 0 ? .5 : 0;
    const gilt = surface(0xfff0dd, {
      map, emissiveMap: map, emissive: 0xc8956b, emissiveIntensity: .18,
      transparent: true, depthWrite: false, metalness: .42, roughness: .38,
    });
    place(cover, stamp, gilt, 0, 0, -.051).rotation.x = Math.PI;
    block(root, .917, .057, 1.237, spine, side * .461, -.248);
    const sheet = new THREE.PlaneGeometry(.92, 1.25, bookPageColumns, bookPageRows);
    shapeBookPage(sheet, side < 0 ? Math.PI : 0, side < 0);
    for (let i = 0; i < 4; i++) place(root, sheet, cream, 0, -.226 + i * .026);
    place(root, sheet, printedPage(side < 0 ? 0 : 2), 0, -.130);
  }
  const turning = new THREE.PlaneGeometry(.92, 1.25, bookPageColumns, bookPageRows);
  turning.attributes.position.setUsage(THREE.DynamicDrawUsage);
  turning.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.13);
  place(root, turning, printedPage(1), 0, -.113);
  place(root, turning, printedPage(3, true), 0, -.113);
  const bookmark = bevel(root, .084, .31, .014, .019, ribbon, -.029, -.11, .648);
  bookmark.rotation.x = -.9;
  const note = group(root, -.59, .37, -.78);
  const notePaper = surface(0xcc9add, {metalness: .26, roughness: .40});
  bevel(note, .48, .35, .043, .061, notePaper);
  const noteInk = surface(0x55335e, {metalness: .15});
  for (const face of [-1, 1]) {
    block(note, .083, .106, .009, noteInk, -.123 * face, .017, face * .034);
    block(note, .050, .072, .006, notePaper, -.123 * face, .017, face * .040);
    block(note, .152, .018, .009, noteInk, .043 * face, .050, face * .034);
    block(note, .112, .018, .009, noteInk, .023 * face, -.018, face * .034);
  }
  const {smoothstep} = THREE.MathUtils;
  let previousAngle = -1;
  return t => {
    const time = t % 10;
    const phase = time * Math.PI / 5;
    const travel = smoothstep(time, .75, 3.2) * (1 - smoothstep(time, 6.6, 9.1));
    const angle = Math.PI * travel;
    if (angle !== previousAngle) {
      shapeBookPage(turning, angle);
      previousAngle = angle;
    }
    note.position.y = .36 + travel * .090 + Math.sin(phase) * .033;
    note.rotation.set(-.13 + .12 * Math.sin(phase), .17, -.23 + travel * .12);
    bookmark.rotation.x = -.88 + Math.sin(phase) * .071;
  };
}

function carSection(parent, width, profile, material) {
  const outline = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(z, y)));
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: width, bevelEnabled: true, bevelSegments: 2, bevelSize: .025, bevelThickness: .022, steps: 1,
  });
  geometry.translate(0, 0, -width / 2);
  geometry.rotateY(-Math.PI / 2);
  return place(parent, geometry, material);
}

function driftCar(root) {
  const stage = group(root, 0, .42);
  const street = surface(0x343644, {roughness: .86, metalness: .06});
  const paint = surface(0xc4bfbc), tire = surface(0x23222b);
  const body = surface(0xe16a36, {metalness: .57, roughness: .24});
  const steel = surface(0xb8bfd7, {metalness: .72, roughness: .26});
  const window = surface(0x314d76, {metalness: .42, roughness: .19});
  const ice = neon(0xafedff), red = neon(0xff7364);

  const road = bevel(stage, 1.84, 2.55, .12, .14, street, 0, -.607);
  road.rotation.x = -Math.PI / 2;
  const markings = texture(320, 448, (ctx, width, height) => {
    ctx.strokeStyle = '#131722bd';
    ctx.lineCap = 'round';
    ctx.lineWidth = width * .038;
    for (const offset of [0, width * .23]) {
      ctx.beginPath();
      ctx.moveTo(width * .26 + offset, height * .89);
      ctx.bezierCurveTo(width * .60 + offset, height * .58,
        width * .09 + offset, height * .32, width * .39 + offset, height * .11);
      ctx.stroke();
    }
    ctx.strokeStyle = '#dfd5c6';
    ctx.lineCap = 'butt';
    ctx.lineWidth = width * .023;
    ctx.setLineDash([height * .081, height * .053]);
    ctx.beginPath();
    ctx.moveTo(width * .08, height * .12);
    ctx.lineTo(width * .08, height * .88);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? '#d68a61' : '#e9ded0';
      ctx.fillRect(width * .89, height * (.12 + i * .065), width * .091, height * .065);
    }
  });
  markings.anisotropy = 4;
  const track = place(stage, new THREE.PlaneGeometry(1.75, 2.44),
    surface(0xffffff, {map: markings, transparent: true, depthWrite: false, roughness: .9}), 0, -.517);
  track.rotation.x = -Math.PI / 2;

  const car = group(stage, .06, 0, 0);
  carSection(car, .91, [[-1.04,-.32],[1.01,-.32],[1.075,-.23],[.985,-.055],[-.945,-.023],[-1.075,-.14]], body);
  carSection(car, .727, [[-.72,-.052],[.676,-.068],[.34,.235],[-.37,.265]], window);
  bevel(car, .64, .074, .68, .034, body, 0, .245, -.069);
  block(car, .054, .018, .35, paint, 0, -.034, .775);
  block(car, .060, .018, .482, paint, 0, .287, -.070);
  for (const x of [-.34, .34]) {
    bevel(car, .166, .079, .063, .026, ice, x, -.113, 1.067);
    bevel(car, .146, .055, .041, .015, red, x, -.124, -1.077);
    block(car, .025, .043, 1.43, tire, Math.sign(x) * .468, -.308, .01);
    block(car, .036, .16, .037, steel, x * .85, .02, -.908);
  }
  bevel(car, 1.015, .041, .17, .019, body, 0, .106, -.909);
  bevel(car, .377, .073, .038, .023, tire, 0, -.226, 1.064);
  for (let i = -1; i <= 1; i++) block(car, .27, .006, .012, steel, 0, -.224 + i * .014, 1.088);
  bevel(car, .23, .059, .016, .011, paint, 0, -.212, -1.1);

  const axleX = .465, rearAxleZ = -.66;
  const wheels = [];
  for (const x of [-axleX, axleX]) {
    for (const z of [rearAxleZ, .654]) {
      const wheel = group(car, x, -.337, z);
      wheel.rotation.z = Math.PI / 2;
      const axle = group(wheel);
      cylinder(axle, .212, .142, tire);
      const side = -Math.sign(x);
      cylinder(axle, .147, .024, steel, 0, side * .080);
      cylinder(axle, .064, .035, body, 0, side * .095);
      for (let i = 0; i < 5; i++) {
        const spoke = group(axle);
        spoke.rotation.y = i * 2 * Math.PI / 5;
        block(spoke, .023, .018, .076, tire, 0, side * .102, .095);
      }
      wheels.push(axle);
    }
  }
  const haze = texture(64, 64, (ctx, width, height) => {
    for (const [x, y, radius, alpha] of [[25, 36, 23, .78], [38, 25, 19, .59], [43, 37, 15, .49]]) {
      const cloud = ctx.createRadialGradient(x, y, 0, x, y, radius);
      cloud.addColorStop(0, `rgba(235, 239, 251, ${alpha})`);
      cloud.addColorStop(.57, `rgba(221, 226, 243, ${alpha * .48})`);
      cloud.addColorStop(1, 'rgba(210, 216, 238, 0)');
      ctx.fillStyle = cloud;
      ctx.fillRect(0, 0, width, height);
    }
  });
  const puffsPerTire = 3, puffLifetime = 1.4;
  const smoke = Array.from({length: 2 * puffsPerTire}, () => {
    const puff = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haze, color: 0xd1d7e9, depthWrite: false, transparent: true,
    }));
    stage.add(puff);
    return puff;
  });

  const driftRate = 1.12;
  const driftYaw = slide => -.43 + .26 * slide;
  const driftX = slide => .055 + .14 * slide;
  return t => {
    const phase = t * driftRate;
    const slide = Math.sin(phase);
    car.rotation.y = driftYaw(slide);
    car.position.x = driftX(slide);
    car.rotation.z = .042 * Math.sin(phase + .8);
    wheels.forEach(wheel => { wheel.rotation.y = t * 4.15; });
    smoke.forEach((puff, index) => {
      const side = index < puffsPerTire ? -1 : 1;
      const stagger = (index % puffsPerTire) / puffsPerTire + (side > 0 ? .15 : 0);
      const age = (t / puffLifetime + stagger) % 1;
      // The trail starts at the tire's position when it emitted this puff.
      const emissionSlide = Math.sin((t - age * puffLifetime) * driftRate);
      const yaw = driftYaw(emissionSlide);
      const cosYaw = Math.cos(yaw), sinYaw = Math.sin(yaw);
      const tireX = side * axleX;
      puff.position.set(
        driftX(emissionSlide) + tireX * cosYaw + rearAxleZ * sinYaw + age * side * .24,
        -.49 + age * .41,
        -tireX * sinYaw + rearAxleZ * cosYaw - age * .57,
      );
      const size = .17 + .35 * age;
      puff.scale.set(size, size * .83, 1);
      const fadeIn = THREE.MathUtils.smoothstep(age, 0, .18);
      const fadeOut = 1 - THREE.MathUtils.smoothstep(age, .21, .76);
      puff.material.opacity = .69 * fadeIn * fadeOut;
    });
  };
}

function statusMonitor(root) {
  const caseMetal = surface(0x678497, {metalness: .52, roughness: .34});
  const slate = surface(0x2c3c50, {metalness: .34, roughness: .45});
  const trim = surface(0x9fb3be, {metalness: .59, roughness: .32});
  const muted = surface(0x466268, {metalness: .21, roughness: .54});
  const line = surface(0x62a7a0, {emissive: 0x246e66, emissiveIntensity: .26, roughness: .49});
  const mint = neon(0x8aeed4);
  const amber = neon(0xffb56e);
  const {smoothstep} = THREE.MathUtils;

  const platform = bevel(root, 2.28, 1.32, .13, .15, slate, 0, -.54);
  platform.rotation.x = -Math.PI / 2;
  for (const x of [-.85, .85]) {
    block(root, .27, .052, .20, caseMetal, x, -.635, -.39);
    block(root, .27, .052, .20, caseMetal, x, -.635, .39);
  }
  block(root, 1.32, .028, .011, trim, 0, -.55, .691);
  block(root, .182, .029, .014, mint, -.82, -.55, .691);
  block(root, .07, .029, .014, amber, .83, -.55, .691);

  const monitor = group(root, -.44, .12, -.08);
  monitor.rotation.y = .09;
  bevel(monitor, 1.28, 1.07, .23, .11, caseMetal);
  bevel(monitor, 1.19, .97, .06, .081, slate, 0, .006, .137);
  bevel(monitor, .34, .29, .29, .075, caseMetal, 0, -.48, -.08);
  for (const y of [-.13, -.055, .020, .095, .17]) {
    block(monitor, .65, .023, .013, slate, 0, y, -.155);
  }
  for (const x of [-.48, .48]) {
    const fastener = cylinder(monitor, .036, .018, trim, x, .36, -.159);
    fastener.rotation.x = Math.PI / 2;
  }

  const screenMap = texture(256, 192, (ctx, width, height) => {
    ctx.fillStyle = '#172e3b';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#b6e9e6';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText('Platonus', 18, 35);
    ctx.fillStyle = '#8db8c0';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('Проверка доступности', 19, 59);
    ctx.fillStyle = '#284656';
    for (let i = 0; i < 5; i++) ctx.fillRect(17, 79 + 20 * i, 222, 1);
    for (let i = 0; i < 10; i++) ctx.fillRect(17 + 24 * i, 80, 1, 80);
    ctx.fillStyle = '#6b929a';
    ctx.fillRect(20, 175, 35, 4);
    ctx.fillRect(62, 175, 18, 4);
    ctx.fillStyle = '#a5d9cf';
    ctx.fillRect(193, 172, 40, 8);
  });
  place(monitor, new THREE.PlaneGeometry(1.084, .813),
    new THREE.MeshBasicMaterial({map: screenMap, toneMapped: false}), 0, .012, .184);
  const trace = [
    [-.448, -.158], [-.331, -.158], [-.268, -.088], [-.194, -.213], [-.088, .06],
    [.002, -.197], [.078, -.113], [.164, -.113], [.26, -.047], [.324, -.144], [.449, -.144],
  ].map(([x, y]) => new THREE.Vector3(x, y, .196));
  for (let i = 1; i < trace.length; i++) {
    strut(monitor, trace[i - 1].toArray(), trace[i].toArray(), .009, line);
  }
  const probe = globe(monitor, .033, mint);
  const signal = Array.from({length: 3}, (_, i) => {
    const led = neon(0x72e1be);
    block(root, .078, .016, .033, led, .245 + .122 * i, -.443, .44);
    return led;
  });

  const notice = group(root, .655, .104, .27);
  const flash = neon(0x99f6d6);
  const relay = neon(0x79c6ba);
  ring(root, .211, .007, relay, .655, -.437, .255).rotation.x = -Math.PI / 2;
  bevel(notice, .713, .484, .104, .068, caseMetal);
  bevel(notice, .649, .414, .027, .052, slate, 0, 0, .061);
  const icon = cylinder(notice, .111, .028, muted, -.154, .013, .092);
  icon.rotation.x = Math.PI / 2;
  strut(notice, [-.211, .013, .112], [-.171, -.029, .112], .014, flash);
  strut(notice, [-.171, -.029, .112], [-.096, .055, .112], .014, flash);
  block(notice, .218, .024, .014, trim, .096, .042, .085);
  block(notice, .15, .017, .014, muted, .061, -.025, .085);
  block(notice, .253, .015, .018, flash, .009, -.172, .085);
  for (const x of [-.19, -.11, -.03, .05, .13, .21]) {
    block(notice, .048, .014, .014, slate, x, .079, -.077);
  }

  return t => {
    const phase = (t % 7.2) / 7.2;
    const sweep = smoothstep(phase, .045, .47) * (trace.length - 1);
    const i = Math.min(trace.length - 2, Math.floor(sweep));
    probe.position.copy(trace[i]).lerp(trace[i + 1], sweep - i);
    const sending = smoothstep(phase, .045, .10) * (1 - smoothstep(phase, .48, .58));
    probe.visible = sending > 0;
    probe.scale.setScalar(sending);
    flash.emissiveIntensity = .22 + .77 * smoothstep(phase, .50, .59) * (1 - smoothstep(phase, .67, .89));
    const delivered = smoothstep(phase, .48, .68) * (1 - smoothstep(phase, .79, .97));
    relay.emissiveIntensity = .15 + .7 * delivered;
    notice.position.y = .104 + .22 * delivered;
    notice.rotation.y = .085 + .10 * delivered;
    notice.rotation.z = .075 * delivered;
    signal.forEach((led, j) => {
      const pulse = smoothstep(phase, .39 + j * .05, .44 + j * .05) * (1 - smoothstep(phase, .47 + j * .05, .57 + j * .05));
      led.emissiveIntensity = .12 + pulse * 1.12;
    });
  };
}

const definitions = {
  moon: [moon, 0xaa8fe4, 1.03],
  neighbors: [neighbors, 0x76d5aa, 1.1, 97],
  dida: [keyboard, 0xcda2f0, 1.19, 97],
  flight: [drone, 0x5dbbff, 1.1],
  shop: [shop, 0xf4a481, 1.13, 110],
  civic: [civicPipeline, 0x91a6ff, 1.05],
  kindergarten: [kindergarten, 0xe0bd77, 1.13, 95],
  chat: [chat, 0xd2a4fc, 1.11, 98],
  sql: [sql, 0x6bdcbf, 1.10],
  voice: [voice, 0xffa46a, 1.13, 95],
  agro: [fields, 0x8bd7a2, .965, 110],
  bilim: [book, 0xd99df2, 1.10, 115],
  platonus: [statusMonitor, 0x95dac8, 1.04, 108],
  apex: [driftCar, 0xffaa6e, 1.02],
};

export function makeScene(name, lunarImage) {
  // Default inspection framing leaves room for the complete animated model during rotation.
  const [build, accent, scale, fitZoom = 100] = definitions[name];
  const scene = new THREE.Scene();
  const model = group(scene);
  model.scale.setScalar(scale);
  const update = build(model, lunarImage);
  scene.add(new THREE.HemisphereLight(0xeae7fb, 0x362e47, 1.65));
  const key = new THREE.DirectionalLight(0xffe2be, 2.82);
  key.position.set(-3, 3.8, 4.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(accent, 3.4);
  rim.position.set(1.9, 2.4, -3.8);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xbdcaff, .75);
  fill.position.set(4.8, 2.8, 5);
  scene.add(fill);
  const camera = new THREE.PerspectiveCamera(29, 660 / 420, .1, 40);
  camera.position.set(2.75, 2.02, 5.8);
  camera.lookAt(0, 0, 0);
  return { scene, model, camera, update, fitZoom };
}

function studioReflection(renderer) {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x252432);
  const panels = [
    [5, 3.4, 0xffe7cc, 2.8, [-4, 3.1, 4.5]],
    [2.1, 4.7, 0x8bafff, 2.4, [4.2, 1.5, 1.5]],
    [4.5, .85, 0xff9f75, 2.3, [.5, 2, -5]],
    [4, 3.9, 0xe9f0ff, 2.3, [1.4, 5, -1.1]],
  ];
  for (const [width, height, color, intensity, position] of panels) {
    const material = new THREE.MeshBasicMaterial({color, side: THREE.DoubleSide});
    material.color.multiplyScalar(intensity);
    const panel = place(studio, new THREE.PlaneGeometry(width, height), material, ...position);
    panel.lookAt(0, 0, 0);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  try {
    return generator.fromScene(studio, .035, .1, 25, {size: 128});
  } finally {
    generator.dispose();
    for (const panel of studio.children) {
      panel.geometry.dispose();
      panel.material.dispose();
    }
  }
}

export function mountShowcase(section, covers, {onDemand = false, autoPreviews = !onDemand, onAvailabilityChange} = {}) {
  const button = section.querySelector('.model-toggle');
  const motion = createMotionPreference('gallery');
  const compact = matchMedia('(max-width: 720px)');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return;
  }
  renderer.setClearAlpha(0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  let reflection;
  const cards = new Map();
  const visible = new Set();
  const scenes = covers.map(cover => ({
    id: cover.dataset.model,
    name: cover.closest('article').querySelector('h3').textContent.trim(),
    prepare: () => available ? prepareCard(cover) : null,
  }));
  const inspector = createInspector(document.querySelector('#model-inspector'), drawInspection, sync, scenes);
  if (onDemand && !inspector) {
    renderer.dispose();
    return null;
  }
  const lunarImage = typeof Image === 'function' ? new Image() : null;
  if (lunarImage) {
    // NASA Scientific Visualization Studio, CGI Moon Kit (https://svs.gsfc.nasa.gov/4720/).
    lunarImage.addEventListener('load', () => {
      const cover = section.querySelector('[data-model="moon"]');
      const card = cards.get(cover);
      requestAnimationFrame(() => {
        if (!available) return;
        if (inspector?.open) inspector.refresh(card);
        else if (visible.has(card)) paint(card);
      });
    }, {once: true});
  }
  let frame = 0;
  let previous = 0;
  let available = true;
  let observer;

  function draw(art, context, width, height, time, yaw, pitch, zoom, lift) {
    if (!available) return;
    const {model, scene, camera, update} = art;
    if (renderer.isWebGLRenderer && reflection === undefined) {
      try { reflection = studioReflection(renderer); } catch { reflection = null; }
    }
    const environment = reflection?.texture ?? null;
    if (scene.environment !== environment) {
      scene.environment = environment;
      scene.environmentIntensity = .59;
    }
    model.rotation.set(pitch, yaw, 0);
    model.position.y = lift;
    update(time);
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    if (renderer.domElement.width !== width || renderer.domElement.height !== height) {
      renderer.setSize(width, height, false);
    }
    renderer.render(scene, camera);
    context.clearRect(0, 0, width, height);
    context.drawImage(renderer.domElement, 0, 0);
  }

  function drawInspection(art, context, width, height, time, view) {
    draw(art, context, width, height, time, view.yaw, view.pitch, view.zoom, 0);
  }

  function paint(card) {
    const yaw = Math.sin(card.time * .52) * .43 + card.tiltX;
    const pitch = Math.sin(card.time * .7 + .5) * .075 + card.tiltY;
    const lift = Math.sin(card.time * 1.15) * .055;
    const canvas = card.ctx.canvas;
    const width = compact.matches ? 484 : 660;
    const height = compact.matches ? 308 : 420;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    draw(card.art, card.ctx, width, height, card.time, yaw, pitch, 1, lift);
    card.cover.classList.add('has-model');
  }

  function advance(now) {
    const interval = inspector?.open ? 32 : compact.matches ? 40 : 32;
    if (now - previous >= interval) {
      const elapsed = previous ? Math.min(now - previous, 65) / 1000 : 0;
      previous = now;
      if (inspector?.open) {
        inspector.advance(elapsed);
      } else {
        for (const card of visible) {
          card.time += elapsed;
          paint(card);
        }
      }
    }
    frame = requestAnimationFrame(advance);
  }

  function sync() {
    const paused = motion.paused;
    if (observer) button.textContent = paused ? 'Запустить 3D' : 'Пауза 3D';
    const animating = inspector?.open ? inspector.playing : !paused && visible.size;
    if (available && animating && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(advance);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    }
  }

  function prepareCard(cover) {
    const existing = cards.get(cover);
    if (existing) return existing;

    const canvas = cover.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const model = cover.dataset.model;
    if (model === 'moon' && lunarImage) {
      const smallTexture = compact.matches || navigator.connection?.saveData;
      lunarImage.src = smallTexture
        ? './assets/models/lunar-surface-mobile.webp'
        : './assets/models/lunar-surface.webp';
    }
    const art = makeScene(model, model === 'moon' ? lunarImage : undefined);
    const card = {cover, ctx, art, time: 0, tiltX: 0, tiltY: 0};
    cards.set(cover, card);
    return card;
  }

  function openModel(cover, trigger = cover.querySelector('.model-open')) {
    if (!available || !inspector) return false;
    const card = prepareCard(cover);
    if (!card) return false;
    const name = cover.closest('article').querySelector('h3').textContent;
    inspector.show(card, name, trigger);
    return true;
  }

  function updateVisibleCovers(entries) {
    if (!available) return;
    for (const entry of entries) {
      const cover = entry.target;
      if (!entry.isIntersecting) {
        visible.delete(cards.get(cover));
        continue;
      }
      const card = prepareCard(cover);
      if (!card) continue;
      if (!cover.classList.contains('has-model') || (motion.paused && !inspector?.open)) {
        paint(card);
      }
      button.hidden = false;
      if (inspector) cover.querySelector('.model-open').hidden = false;
      visible.add(card);
    }
    sync();
  }

  function observePreviews() {
    if (observer) return;
    observer = new IntersectionObserver(updateVisibleCovers, {rootMargin: '30px'});
    for (const cover of covers) {
      // On-demand cover actions are already owned by the loader.
      if (!onDemand && inspector) {
        const trigger = cover.querySelector('.model-open');
        const name = cover.closest('article').querySelector('h3').textContent;
        trigger.setAttribute('aria-label', 'Рассмотреть 3D-модель ' + name);
        trigger.addEventListener('click', () => openModel(cover));
      }
      observer.observe(cover);
      cover.addEventListener('pointermove', event => {
        const card = cards.get(cover);
        if (!card || motion.paused || event.pointerType !== 'mouse') return;
        const box = cover.getBoundingClientRect();
        card.tiltX = ((event.clientX - box.left) / box.width - .5) * .45;
        card.tiltY = ((event.clientY - box.top) / box.height - .5) * .26;
      });
      cover.addEventListener('pointerleave', () => {
        const card = cards.get(cover);
        if (card) card.tiltX = card.tiltY = 0;
      });
    }
    button.addEventListener('click', () => {
      motion.toggle();
      sync();
    });
  }

  function startPreviews() {
    if (!available) return false;
    observePreviews();
    if (motion.paused) motion.toggle();
    button.hidden = false;
    sync();
    return true;
  }

  document.addEventListener('visibilitychange', sync);
  compact.addEventListener('change', () => {
    if (!inspector?.open && motion.paused) for (const card of visible) paint(card);
  });
  motion.onSystemChange(() => {
    if (motion.paused) inspector?.pause();
    sync();
  });
  renderer.domElement.addEventListener('webglcontextlost', () => {
    available = false;
    const focus = document.activeElement;
    observer?.disconnect();
    visible.clear();
    for (const cover of covers) {
      cover.classList.remove('has-model');
      if (inspector) {
        const trigger = cover.querySelector('.model-open');
        trigger.hidden = true;
        if (focus === trigger) cover.closest('article').focus({preventScroll: true});
      }
    }
    inspector?.close();
    if (observer) {
      button.hidden = true;
      if (focus === button) section.querySelector('a[href="#catalog"]').focus({preventScroll: true});
    }
    sync();
    onAvailabilityChange?.(false);
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    reflection?.dispose();
    reflection = undefined;
    available = true;
    for (const cover of covers) {
      if (observer) observer.observe(cover);
      else if (inspector) cover.querySelector('.model-open').hidden = false;
    }
    onAvailabilityChange?.(true);
  });
  if (autoPreviews) observePreviews();
  return {openModel, startPreviews};
}
