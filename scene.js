var __defProp = Object.defineProperty;
var __getOwnPropSymbols = Object.getOwnPropertySymbols;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __propIsEnum = Object.prototype.propertyIsEnumerable;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __spreadValues = (a, b) => {
  for (var prop2 in b || (b = {}))
    if (__hasOwnProp.call(b, prop2))
      __defNormalProp(a, prop2, b[prop2]);
  if (__getOwnPropSymbols)
    for (var prop2 of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop2))
        __defNormalProp(a, prop2, b[prop2]);
    }
  return a;
};
const T = THREE, root = document.querySelector("main"), notice = document.querySelector("#message");
const controls = [...document.querySelectorAll("#places button")];
const world = new T.Scene(), camera = new T.PerspectiveCamera(55, 1, 0.08, 74);
world.background = new T.Color(16772559);
world.fog = new T.FogExp2(16772559, 0.021);
let renderer = null;
try {
  renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
} catch (error) {
  console.warn("3D \u6E32\u67D3\u4E0D\u53EF\u7528", error);
}
if (renderer) root.insertBefore(renderer.domElement, root.firstChild);
function resize() {
  if (!renderer) return;
  camera.aspect = root.clientWidth / root.clientHeight;
  camera.fov = 2 * Math.atan(0.36 / Math.min(0.78, camera.aspect)) * 180 / Math.PI;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
  renderer.setSize(root.clientWidth, root.clientHeight, false);
}
resize();
addEventListener("resize", resize);
const tex = {}, mat = {}, prefabs = {}, loader = new T.TextureLoader();
const plane = new T.PlaneGeometry(1, 1), cube = new T.BoxGeometry();
const flat = (color, opts = {}) => new T.MeshBasicMaterial(__spreadValues({ color }, opts));
const standard = (color, opts = {}) => new T.MeshStandardMaterial(__spreadValues({ color, roughness: 0.68 }, opts));
function mesh(parent, g, m, x2, y, z, width = 1, height = 1, depth = 1) {
  const node = new T.Mesh(g, m);
  node.position.set(x2, y, z);
  node.scale.set(width, height, depth);
  parent.add(node);
  return node;
}
function floor(parent, m, x2, y, z, width, depth) {
  const n = mesh(parent, plane, m, x2, y, z, width, depth);
  n.rotation.x = -Math.PI / 2;
  return n;
}
function wash() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const pen = c.getContext("2d"), g = pen.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#431e09cc");
  g.addColorStop(0.55, "#54200d72");
  g.addColorStop(1, "#49270a00");
  pen.fillStyle = g;
  pen.fillRect(0, 0, 128, 128);
  return flat(16777215, { map: new T.CanvasTexture(c), transparent: true, depthWrite: false });
}
function shadow(parent, x2, y, z, w, l) {
  const n = floor(parent, mat.shadow, x2, y + 9e-3, z, w, l);
  n.rotation.z = 0.32;
  return n;
}
function tiled(base, u, v) {
  const m = tex[base].clone();
  m.wrapS = m.wrapT = T.SprintedRepeatWrapping;
  m.repeat.set(u, v);
  m.anisotropy = 4;
  m.needsUpdate = true;
  return m;
}
function surface(color, map, water = false) {
  const m = standard(color, { map, roughness: water ? 0.24 : 0.64 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.t = clock;
    shader.vertexShader = "varying vec3 pos;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvec4 localPos=vec4(position,1.);\n#ifdef USE_INSTANCING\nlocalPos=instanceMatrix*localPos;\n#endif\npos=(modelMatrix*localPos).xyz;");
    shader.fragmentShader = "varying vec3 pos;uniform float t;\n" + shader.fragmentShader.replace("#include <map_fragment>", "\n      vec2 uv=vMapUv;\n      ".concat(water ? "uv+=.012*sin(uv.yx*23.+t*1.65)+.004*cos(uv*56.-t);" : "", "\n      diffuseColor*=texture2D(map,uv);\n      float pane=fract((pos.z+.46*pos.x+80.)/8.);\n      float sun=smoothstep(.09,.16,pane)*(1.-smoothstep(.84,.91,pane));\n      sun*=.52+.48*smoothstep(.0,.055,abs(pane-.5));\n      float edge=smoothstep(2.05,2.42,abs(pos.x));\n      diffuseColor.rgb*=mix(vec3(.65,.58,.53),vec3(1.22,1.14,1.04),sun)* (1.-edge*.28);\n    "));
  };
  m.customProgramCacheKey = () => water ? "ripples" : "oak";
  return m;
}
const clock = { value: 0 };
function glassJar(key) {
  const nuts = key === "nuts", profile = [[0, 0.42], [0.035, 0.49], [0.73, 0.49], [0.803, 0.45], [0.83, 0.41], [0.86, 0.47], [0.98, 0.47], [1, 0.42]];
  const g = new T.LatheGeometry(profile.map(([y, r]) => new T.Vector2(r, y)), 32);
  const { position, uv } = g.attributes;
  for (let i = 0; i < uv.count; i++) {
    const x2 = position.getX(i), y = position.getY(i);
    const radius = nuts ? 0.68 : 0.74;
    uv.setXY(i, 0.5 + x2 * radius, 0.13 + y * 0.69);
  }
  return g;
}
function prepare() {
  world.add(new T.HemisphereLight(16774627, 16767670, 1.52));
  const fill = new T.DirectionalLight(16773074, 0.82);
  fill.position.set(4, 5, 5);
  world.add(fill);
  const light = new T.DirectionalLight(16772820, 1.83);
  light.position.set(5, 8, -2);
  world.add(light);
  mat.shadow = wash();
  mat.wood = surface(16771292, tiled("wood", 1, 2));
  mat.dark = surface(16424890, tiled("wood", 1, 2));
  mat.water = surface(11925247, tiled("water", 1, 3), true);
  mat.wall = flat(13747897, { map: tiled("tile", 2, 1) });
  mat.window = flat(16777215, { map: tex.window });
  mat.ceiling = flat(16772565);
  mat.beam = flat(12751456, { map: tex.wood });
  mat.palm = flat(16777215, { map: tex.basil, alphaTest: 0.6, side: T.DoubleSide });
  mat.palm.map = tex.basil.clone();
  mat.palm.map.repeat.y = 0.588;
  mat.palm.map.offset.y = 0.405;
  mat.palm.map.needsUpdate = true;
  mat.ivory = standard(16773074);
  mat.rim = standard(15840373, { map: tex.wood });
  mat.chrome = standard(14276041, { metalness: 0.14, roughness: 0.32 });
  mat.counter = surface(16773598, tiled("wood", 1, 3));
  for (const key of Object.keys(tex)) {
    mat["p" + key] = flat(16777215, { map: tex[key], alphaTest: 0.55, side: T.DoubleSide });
  }
  for (const key of ["nuts", "oats"]) {
    prefabs[key] = glassJar(key);
    mat[key] = standard(16775930, { map: tex[key], roughness: 0.28 });
  }
  prefabs.lid = new T.CylinderGeometry(0.47, 0.47, 0.065, 28);
  mat.lid = standard(13074496, { map: tex.wood });
}
const laneSpacing = 1.72;
const lanePaint = flat(0xffe4ac, { transparent: true, opacity: 0.45, depthWrite: false });
const span = 15, sections = /* @__PURE__ */ new Map();
let seed = Math.floor(Math.random() * 1e6), distance = 0, paused = false;
function randomAt(n) {
  let val = seed + n * 20177;
  return () => (val = Math.imul(1664525, val) + 1013904223 >>> 0) / 4294967296;
}
const palettes = [["tools", "basil", "oats", "cloth", "nuts"], ["berry", "nuts", "tools", "oats", "cloth"], ["berry", "lemon", "basil", "cloth", "oats"]];
const heights = { oats: 1.65, nuts: 2.25, tools: 3.48, basil: 2.4, cloth: 1.25, bread: 1.86, tap: 3.8, berry: 1.52, lemon: 1.16 };
function prop(group2, key, side, z, rand) {
  const height = heights[key] * (1.08 + 0.2 * rand());
  const width = height * tex[key].image.width / tex[key].image.height;
  const x2 = side * (2.58 + 0.5 * width + rand() * 0.48), y = 0.145;
  if (prefabs[key]) {
    mesh(group2, prefabs[key], mat[key], x2, y, z, width, height, width);
    mesh(group2, prefabs.lid, mat.lid, x2, y + height * 0.991, z, width * 1.033, height * 1.8, width * 1.033);
  } else {
    const p = mesh(group2, plane, mat["p" + key], x2, y + height * 0.5, z, width, height);
    p.rotation.y = -side * 0.27;
  }
  shadow(group2, x2 - 0.31, y, z + 0.16, width * 1.67, width * 0.89);
  shadow(group2, x2 - 0.97, y, z + 0.49, width * 2.14, width * 0.84);
}
function makeSection(i) {
  const group2 = new T.Group(), r = randomAt(i), theme = [0, 2, 1, 3][themeAt(i * span)], wet = theme === 2;
  group2.position.z = -span * i - 4.2;
  group2.scale.z = span / 16;
  world.add(group2);
  sections.set(i, group2);
  floor(group2, wet ? mat.water : theme === 1 ? mat.dark : mat.wood, 0, 0, -8, 4.82, 16.005);
  for (const side of [-1, 1]) {
    for (const z of [-2, -6, -10, -14]) {
      floor(group2, lanePaint, side * laneSpacing / 2, 0.004, z, 0.045, 2.6);
    }
  }
  const ceiling = floor(group2, mat.ceiling, 0, 7.97, -8, 14, 16.02);
  ceiling.rotation.x = Math.PI / 2;
  for (const z of [-3, -11]) {
    mesh(group2, cube, mat.beam, 0, 7.71, z, 14, 0.54, 0.49);
    mesh(group2, cube, mat.ivory, 0, 7.39, z, 14, 0.11, 0.61);
  }
  if (theme !== 1) {
    const foliage = mesh(group2, plane, mat.palm, -3.64, 5.08, -11, 5.1, 3.26);
    foliage.rotation.z = -0.51;
    const leaves = mesh(group2, plane, mat.palm, -3.18, 4.97, -10, 4, 2.9);
    leaves.rotation.z = -0.95;
  }
  for (const side of [-1, 1]) {
    floor(group2, theme === 1 ? mat.dark : mat.counter, side * 4.7, 0.14, -8, 4.6, 16.01);
    mesh(group2, cube, wet ? mat.chrome : mat.rim, side * 2.43, -0.05, -8, 0.13, 0.4, 16.005);
    const wall = mesh(group2, plane, mat.wall, side * 6.96, 4, -8, 16, 8);
    wall.rotation.y = -side * Math.PI / 2;
    if (side === 1 || theme === 2) {
      for (const z of [-4, -12]) {
        const pane = mesh(group2, plane, mat.window, side * 6.9, 3.74, z, 6.5, 6.05);
        pane.rotation.y = wall.rotation.y;
        mesh(group2, cube, mat.ivory, side * 6.74, 0.73, z, 0.51, 0.16, 6.7);
      }
    } else {
      mesh(group2, cube, mat.rim, -6.33, 4.66, -8, 1.28, 0.18, 16);
    }
    let last2 = "";
    for (let j = 0; j < 4; j++) {
      const choices = palettes[theme === 3 ? 0 : theme].filter((k) => k !== last2);
      let key = choices[Math.floor(r() * choices.length)];
      if (wet && side === 1 && j === 2) key = "tap";
      if (i === 0 && j === 2) key = side < 0 ? "tools" : "nuts";
      if (i === 0 && j === 3) key = side < 0 ? "basil" : "oats";
      if (i === 2 && j === 2) key = side < 0 ? "basil" : "cloth";
      prop(group2, key, side, -2 - 4 * j + (r() - 0.5) * 0.83, r);
      last2 = key;
    }
  }
  if (wet) {
    for (const s of [-1, 1]) mesh(group2, cube, mat.chrome, s * 2.44, 0.16, -8, 0.2, 0.34, 16);
  }
  if (theme === 1) sweets(group2);
  const sets = /* @__PURE__ */ new Map();
  for (const item of group2.children) {
    if (item.material === mat.parch) continue;
    const id = item.material.id + "-" + item.geometry.id;
    if (!sets.has(id)) sets.set(id, []);
    sets.get(id).push(item);
  }
  for (const items of sets.values()) {
    if (items.length < 2) continue;
    const first = items[0], batch = new T.InstancedMesh(first.geometry, first.material, items.length);
    items.forEach((item, j) => {
      item.updateMatrix();
      batch.setMatrixAt(j, item.matrix);
      group2.remove(item);
    });
    group2.add(batch);
  }
}
function retire(group2) {
  world.remove(group2);
  group2.children.forEach((item) => {
    if (item.isInstancedMesh) item.dispose();
  });
}
const mist = (() => {
  const cloud = new T.Group();
  world.add(cloud);
  const pixels = new Uint8Array(128 * 128 * 4);
  let seed2 = 713;
  for (let i = 0; i < pixels.length; i++) {
    seed2 = Math.imul(seed2, 1664525) + 1013904223 >>> 0;
    pixels[i] = seed2 >>> 24;
  }
  const noise = new T.DataTexture(pixels, 128, 128, T.RGBAFormat);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = noise.magFilter = T.LinearFilter;
  noise.needsUpdate = true;
  for (let i = 0; i < 3; i++) {
    const vapor = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { field: { value: noise }, t: clock, layer: { value: i }, amount: { value: 0 } },
      vertexShader: "\n       varying vec2 coord;\n       varying float height;\n       void main(){\n         coord=uv*2.-1.;\n         vec4 p=modelMatrix*vec4(position,1.);\n         height=p.y;\n         gl_Position=projectionMatrix*viewMatrix*p;\n       }",
      fragmentShader: "\n       varying vec2 coord;\n       varying float height;\n       uniform sampler2D field;\n       uniform float t,layer,amount;\n       void main(){\n         vec2 drift=vec2(t*(.49-.42*layer),-.36*t);\n         vec2 p=coord*vec2(5.,3.)+layer*31.+drift;\n         vec2 warp=texture2D(field,p*.006).rg-.5;\n         p+=warp*1.4;\n         float n=.53*texture2D(field,p/128.).b\n                +.28*texture2D(field,(p*2.2-drift*.72)/128.).r\n                +.13*texture2D(field,p*5./128.).g\n                +.06*texture2D(field,p*11./128.).a;\n         float edge=1.-smoothstep(.63,1.,length(coord));\n         float body=1.-length(coord+warp*.27)+.86*(n-.5);\n         float a=smoothstep(.04,.87,body-.34*(1.-amount))*edge;\n         a*=smoothstep(.0,.68,height)*amount;\n         vec3 color=mix(vec3(.69,.78,.84),vec3(1.,.98,.94),clamp(n+.35*coord.y,0.,1.));\n         gl_FragColor=vec4(color,a*.82);\n       }"
    });
    const bank = mesh(cloud, plane, vapor, 0, 0, 0);
    bank.renderOrder = 2 + i;
    bank.rotation.x = -0.24;
  }
  cloud.visible = false;
  return cloud;
})();
const mistMaterials = /* @__PURE__ */ new WeakMap(), fadedNodes = [];
function showMist() {
  mist.visible = false;
  const target = gates.find((g) => g.misty && g.at - distance < 28 && g.at - distance > -10);
  if (!target) return;
  const d = target.at - distance;
  const density = smooth((28 - d) / 18);
  if (d <= 10) target.o.visible = false;
  else target.o.traverse((node) => {
    if (!node.isMesh || Array.isArray(node.material)) return;
    const base = node.material;
    let faded = mistMaterials.get(base);
    if (!faded) {
      faded = base.clone();
      faded.transparent = true;
      faded.depthWrite = false;
      mistMaterials.set(base, faded);
    }
    faded.opacity = base.opacity * (1 - density);
    fadedNodes.push([node, base]);
    node.material = faded;
  });
  mist.visible = true;
  const depth = 2 + Math.log1p(Math.exp(d - 2));
  mist.position.set(0, 1.12, -distance - 4.2 - depth);
  mist.children.forEach((bank, i) => {
    const amount = smooth((28 - d - i * 2) / (18 - i * 2)) * smooth((d + 10 - i * 1.4) / 13);
    const side = i - 1;
    bank.position.set(
      side * (2.6 - 1.42 * amount) + 0.35 * Math.sin(time * 0.93 + i * 4),
      0.23 * Math.cos(time * 1.17 + i * 2) + 0.26 * side,
      side * 0.95
    );
    bank.scale.set((6.8 + depth * 0.21) * (0.8 + 0.2 * amount), 4.5 + depth * 0.1, 1);
    bank.material.uniforms.amount.value = amount;
  });
}
function render() {
  const index = Math.floor((distance - 4.2) / span);
  for (const [id, group2] of sections) if (id < index || id > index + 4) {
    retire(group2);
    sections.delete(id);
  }
  for (let i = index; i <= index + 4; i++) if (!sections.has(i)) makeSection(i);
  camera.position.set(x * 0.58, 2.58 + Math.max(0, lift - 1.65) * 1.18, -distance);
  const intensity = Math.min(1, quake * 3) * Math.min(1, (quakeDuration - quake) * 8) * (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.18 : 1);
  camera.position.x += intensity * 0.076 * Math.sin(time * 36);
  camera.position.y += intensity * 0.045 * Math.cos(time * 49);
  camera.rotation.set(-0.203, 0, intensity * 0.019 * Math.sin(time * 29));
  clock.value = time;
  poseRunner();
  scenery();
  finishView();
  gates.forEach((g) => updateGate(g, false));
  showWind();
  showMist();
  hud();
  document.querySelector("#rush").hidden = !slip || mode !== "play";
  renderer.render(world, camera);
  for (const [node, base] of fadedNodes) node.material = base;
  fadedNodes.length = 0;
  document.querySelector("strong").textContent = level === endlessLevel
    ? "已跑 " + Math.floor(distance) + " 米"
    : "距终点 " + Math.max(0, Math.ceil(lengths[level - 1] - distance)) + " 米";
}
const group = (parent = world) => {
  const o = new T.Group();
  parent.add(o);
  return o;
};
const sphere = new T.SphereGeometry(1, 36, 28);
const ball = (o, m, x2, y, z, a, b, c) => mesh(o, sphere, m, x2, y, z, a, b, c);
const box = (o, m, x2, y, z, a, b, c) => mesh(o, cube, m, x2, y, z, a, b, c);
const rod = (o, m, x2, y, z, len, r) => {
  const a = mesh(o, new T.CylinderGeometry(r, r, len, 32), m, x2, y, z);
  a.rotation.z = Math.PI / 2;
  return a;
};
const metal = standard(15197667, { metalness: 0.24, roughness: 0.24 }), cream = standard(16770227), green = standard(4345881);
let x = 0, lift = 0, time = 0, vy = 0, move = 0, tilt = 0, neutral = null, drag = null, mode = "loading", cause = null, last = 0;
const legs = [], gates = [], panel = document.querySelector("section"), keys = /* @__PURE__ */ new Set();
let actor, body, shade;
function speckle(color, n) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const pen = c.getContext("2d");
  pen.fillStyle = color;
  pen.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 512, b = Math.random() * 512, r = 0.6 + Math.random() * 3;
    pen.fillStyle = "rgba(15,10,0,.26)";
    pen.beginPath();
    pen.arc(a, b, r, 0, 7);
    pen.fill();
    pen.fillStyle = "rgba(255,249,175,.22)";
    pen.fillRect(a, b - r, r, 1.3);
  }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
function avocado() {
  actor = group();
  shade = shadow(world, 0, 0, 0, 2.35, 1.22);
  shade.rotation.z = 0.53;
  for (const side of [-1, 1]) {
    const arc = mesh(world, new T.TorusGeometry(0.52, 0.017, 6, 24, 2.15), flat(16774346, { transparent: true, depthWrite: false }), 0, 0, 0);
    const streak = ball(world, flat(16773579, { transparent: true, depthWrite: false }), 0, 0, 0, 0.021, 0.014, 0.68);
    trails.push({ side, arc, streak });
  }
  const map = speckle("#607829", 23e3);
  const geo = new T.SphereGeometry(1, 64, 48), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let r = 0.45 * (1 - 0.31 * p.getY(i));
    p.setXYZ(i, p.getX(i) * r, p.getY(i) * 0.62, p.getZ(i) * r);
  }
  geo.computeVertexNormals();
  body = mesh(actor, geo, standard(16777215, { map, bumpMap: map, bumpScale: 9e-3, roughness: 0.5 }), 0, 0, 0);
  for (const side of [-1, 1]) {
    const arm = group(actor);
    hands.push(arm);
    arm.position.y = -0.035;
    ball(arm, green, 0, -0.102, 0, 0.056, 0.147, 0.056);
    ball(arm, green, 0, -0.245, 0, 0.087, 0.098, 0.092);
    ball(arm, green, -side * 0.068, -0.213, 0.028, 0.044, 0.052, 0.043);
    const hip = group(actor);
    hip.position.set(0.18 * side, 0.32, 0);
    ball(hip, green, 0, -0.125, 0, 0.068, 0.15, 0.07);
    ball(hip, green, 0, -0.217, -0.04, 0.097, 0.126, 0.148);
    legs.push(hip);
  }
}
const hands = [], trails = [];
let action = "", age = 0, landing = 0;
const smooth = (v) => {
  v = clamp(v);
  return v * v * (3 - 2 * v);
};
function weight() {
  return smooth(age / 0.135) * smooth((0.78 - age) / 0.16);
}
function poseRunner() {
  const a = time * 17 + distance * 0.45, w = weight(), s = action === "slide" ? w : 0, r = action === "roll" ? w : 0;
  const j = smooth(lift / 0.67), run = 1 - s - r - j;
  const squash = 0.17 * Math.sin(Math.PI * landing / 0.16);
  const turn = action === "roll" ? smooth((age - 0.07) / 0.65) : 0;
  actor.rotation.set(1.29 * s - Math.PI * 2 * turn, 1.15 * s, -move * 0.07 + 0.045 * Math.sin(a) * run, "YXZ");
  actor.scale.set(1 + squash * 0.56 - 0.12 * r, 1 - 0.24 * s - 0.3 * r - squash, 0.99 - 0.27 * s - 0.07 * r);
  actor.position.set(x, 0.83 + lift + 0.057 * Math.abs(Math.sin(a)) * run - 0.47 * s - 0.414 * r - squash * 0.77, -distance - 4.2);
  for (const { side, arc, streak } of trails) {
    arc.visible = r + j > 0;
    arc.material.opacity = 0.84 * r + 0.64 * j;
    arc.position.set(x, actor.position.y, actor.position.z + 0.1);
    arc.rotation.set(0, 0.28, side < 0 ? Math.PI - 6 * turn : -6 * turn);
    if (j > 0) {
      arc.position.y -= 0.27;
      arc.rotation.z = side === 1 ? -0.85 : 2.01;
      arc.scale.set(1.27, 1.27, 1);
    } else arc.scale.set(1, 1, 1);
    streak.visible = s > 0;
    streak.material.opacity = s * 0.88;
    streak.position.set(x + 0.32 * side, 0.026, actor.position.z + 0.51);
    streak.scale.z = s * (0.63 + 0.19 * side);
  }
  body.rotation.y = 0.15 * Math.sin(a) * run;
  legs.forEach((leg, i) => {
    const side = i ? 1 : -1;
    leg.position.y = -0.51 + 0.28 * r - 0.035 * s;
    leg.rotation.x = run * (side * 0.94 * Math.cos(a) - 0.15) + j * (side * 0.67 - 0.28) + s * (0.22 + side * 0.12) + r * 1.74;
    const hand = hands[i];
    hand.position.x = side * (0.382 - 0.06 * r);
    hand.rotation.z = side * (0.47 * run + 2.34 * j + 1.24 * s - 0.83 * r);
    hand.rotation.x = -side * 0.95 * Math.cos(a) * run - 0.6 * s + 1.13 * r;
  });
  shade.position.set(x - 0.32, 0.014, actor.position.z + 0.2);
  shade.scale.x = 2.35 - lift * 0.36;
  buttons.forEach((b) => {
    const on = b.id === action || b.id === "jump" && lift > 0;
    if (b.classList.contains("on") !== on) b.classList.toggle("on", on);
  });
}
let level = 1;
const startAt = 0;
const sprintLength = 205, quakeDuration = 4;
const mixed = [
  { zones: [0, 1], cuts: [245], spacing: 33, sprints: [91], quakes: [] },
  { zones: [1, 2], cuts: [250], spacing: 32, sprints: [], quakes: [132, 355] },
  { zones: [0, 1, 2], cuts: [160, 335], spacing: 31, sprints: [], quakes: [] },
  { zones: [1, 2, 0], cuts: [190, 395], spacing: 30, sprints: [], quakes: [307], winds: [92, 245, 481] },
  { zones: [2, 0, 1], cuts: [185, 390], spacing: 29, sprints: [205], quakes: [55, 450], winds: [155, 410, 535] },
  { zones: [0, 1, 2, 1], cuts: [150, 305, 460], spacing: 28, sprints: [173], quakes: [440], winds: [88, 374, 517] },
  { zones: [1, 0, 2, 1], cuts: [180, 395, 600], spacing: 27, sprints: [185, 573], quakes: [40, 425], winds: [88, 417, 554, 761] },
  { zones: [2, 1, 0, 2], cuts: [185, 386, 590], spacing: 26, sprints: [213, 580], quakes: [55, 435], winds: [73, 164, 413, 531, 752] },
  { zones: [0, 1, 2, 0, 1], cuts: [185, 385, 610, 810], spacing: 25, sprints: [211, 637], quakes: [55, 490], winds: [72, 161, 409, 561, 840, 945] },
  { zones: [1, 2, 0, 1, 2, 0], cuts: [156, 325, 496, 665, 825], spacing: 24, sprints: [174, 502], quakes: [30, 770], winds: [71, 138, 351, 443, 691, 788, 862, 964] }
];
function mix() {
  return mixed[courseNumber() - 7];
}
const endlessSectionLength = 300;
function themeAt(d) {
  if (level === endlessLevel) return Math.max(0, Math.floor(d / endlessSectionLength)) % 3;
  if (courseNumber() <= 6) return Math.floor((courseNumber() - 1) / 2);
  const { cuts, zones } = mix();
  return zones[cuts.filter((v) => d >= v).length];
}
let storms = [], vortex;
function windX(at, t) {
  return 1.78 * Math.sin(at * 1.37 + t * 2 * Math.PI / Math.max(1.7, 2.55 - (courseNumber() - 10) * 0.15));
}
function makeVortex() {
  const base = group();
  shadow(base, 0, 0.045, 0, 1.6, 1.45);
  const vertices = [], ids = [], indices = [];
  for (let i = 0; i < 196; i++) {
    const steps = i < 100 ? 36 : 2;
    for (let j = 0; j <= steps; j++) {
      const k = ids.length;
      for (const side of [-1, 1]) {
        vertices.push(j / steps, side, 0);
        ids.push(i);
      }
      if (j < steps) indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("trail", new T.Float32BufferAttribute(ids, 1));
  geo.setIndex(indices);
  const air = new T.ShaderMaterial({
    uniforms: { t: clock },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: "\n   attribute float trail;\n   uniform float t;\n   varying vec2 st;\n   varying vec4 tint;\n   float hash(float k){return fract(sin(k*43.19+3.71)*7381.54);}\n   void main(){\n     float seed=trail+1., r=hash(seed), b=hash(seed+201.), c=hash(seed+403.);\n     float u=position.x, v=position.y;\n     st=vec2(u,v);\n     bool speck=trail>=100., haze=trail<42., ground=trail>=84.&&trail<100.;\n     float life=fract(c+t*(.23+.18*r));\n     float h=life;\n     float a=6.283*b+t*(5.+2.*r);\n     float w=haze?.21+.27*b:.012+.042*b;\n     if(!speck){\n       float span=haze?5.6:1.2+3.6*c;\n       a+=(u-.5)*span;\n       h+=(u-.5)*span*.029;\n     }\n     if(ground)h=.024+.05*b+.013*sin(a*2.+t);\n     float f=clamp(h,0.,1.);\n     float radius=(.18+.26*f+.65*f*f*f+.23*exp(-f*22.))*(.72+.54*r);\n     if(ground)radius=.32+.41*r;\n     if(speck)radius+=.14+b*.34;\n     radius+=.04*sin(3.*a+7.*f-t*2.);\n     vec3 p=vec3(cos(a)*radius+.16*f*sin(t*2.+f*4.),h*2.85,sin(a)*radius);\n     float fade=smoothstep(0.,.12,life)*(1.-smoothstep(.81,1.,life));\n     if(ground)fade=.74;\n     tint=haze?vec4(.69,.84,.91,.22):vec4(.98,1.,1.,.86);\n     if(haze&&b<.36)tint=vec4(.25,.45,.57,.27);\n     if(speck){\n       float size=.012+.04*r*r;\n       float spin=a+t*4.;\n       vec2 offset=vec2((u-.5)*3.,v)*size;\n       p.xy+=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*offset;\n       tint=b<.32?vec4(1.,.67,.22,1.):vec4(1.,.99,.91,.94);\n     }else p.y+=w*v;\n     tint.a*=fade;\n     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);\n   }",
    fragmentShader: "\n   varying vec2 st;\n   varying vec4 tint;\n   void main(){\n     float endFade=4.*st.x*(1.-st.x);\n     float softness=1.-smoothstep(.0,1.,abs(st.y));\n     gl_FragColor=vec4(tint.rgb,tint.a*endFade*softness);\n   }"
  });
  const wind = mesh(base, geo, air, 0, 0, 0);
  wind.frustumCulled = false;
  return { base };
}
function showWind() {
  const at = storms.find((m) => m - distance < 60 && m - distance > -4);
  if (at === void 0) {
    if (vortex) vortex.base.visible = false;
    return;
  }
  vortex != null ? vortex : vortex = makeVortex();
  vortex.base.visible = true;
  vortex.base.position.set(windX(at, time), 0, -at - 4.2);
}
function checkWind() {
  if (shield) return;
  for (const at of storms) {
    if (Math.abs(distance - at) < 0.67 && Math.abs(x - windX(at, time)) < 0.69) {
      cause = "wind";
      mode = "over";
      return;
    }
  }
}
function buildMixed() {
  const { zones, cuts, spacing, sprints } = mix();
  zones.forEach((zone, index) => {
    const list = routes[zone * 2 + 1], end = cuts[index] || lengths[level - 1];
    let at = (cuts[index - 1] || 0) + 23;
    for (let i = 0; at < end - 16; i++) {
      const id = list[(i + (courseNumber() - 7) * 3 + index) % list.length];
      const kind = 6 * zone + Math.abs(id);
      const sprint = sprints.find((v) => Math.abs(v - at) < 13);
      if (sprint) at = sprint + 25;
      const gap = sprints.some((m) => at >= m && at < m + sprintLength) ? kind % 6 === 3 ? 39 : courseNumber() <= 8 ? 32 : courseNumber() === 9 ? 31 : 30 : kind % 6 === 3 ? Math.max(27, spacing) : kind === 4 ? Math.max(24, spacing) : spacing;
      if (at + Math.max(16, gap - 3) >= end) break;
      if (kind !== 13) itinerary.push({ kind, at, side: id < 0 || Object.is(id, -0) ? -1 : 1 });
      at += gap;
    }
  });
}
const wetAt = (d) => themeAt(d) === 1;
const pink = standard(16745636), mint = standard(8577993), cake = standard(14848840), choc = standard(6763043), icing = standard(16773849);
const candy = [pink, mint, cream, standard(12424175)];
const gem = new T.SphereGeometry(1, 14, 10);
const butter = standard(16760860, { roughness: 0.15 });
function sweets(group2) {
  for (const s of [-1, 1]) {
    box(group2, pink, s * 2.48, 0.18, -8, 0.25, 0.29, 16);
    for (let j = 0; j < 16; j++) mesh(group2, gem, j % 2 ? pink : icing, s * 2.48, 0.32, -j - 0.5, 0.16, 0.17, 0.54);
    for (let j = 0; j < 4; j++) {
      const z = -4 * j - 1;
      box(group2, cream, s * 3.3, 1.3, z, 0.08, 2.45, 0.08);
      for (let i = 0; i < 4; i++) mesh(group2, gem, i % 2 ? icing : candy[j], s * 3.3, 2.58, z + i * 0.08, 0.63 - i * 0.14, 0.63 - i * 0.14, 0.13);
    }
  }
  for (let j = 0; j < 10; j++) for (let i = -1; i <= 1; i++)
    box(group2, choc, i * 1.58, 1e-3, -0.8 - j * 1.6, 1.54, 0.036, 1.55);
}
function sweetGate(g) {
  const { kind: k, o, side: s } = g;
  if (k === 12) {
    for (let i = -2; i <= 2; i++) {
      box(o, cake, i * 0.95, 0.33, 0, 0.92, 0.64, 0.83);
      box(o, pink, i * 0.95, 0.66, 0, 0.92, 0.1, 0.84);
      for (let j = 0; j < 3; j++) ball(o, icing, i * 0.95 + (j - 1) * 0.3, 0.75, 0, 0.16, 0.15, 0.19);
    }
  } else if (k === 14) {
    for (let i = 0; i < 14; i++) rod(o, i % 2 ? pink : icing, (i - 6.5) * 0.35, 1.38, 0, 0.35, 0.34);
    for (const a of [-1, 1]) rod(o, choc, a * 2.43, 0.84, 0, 1.68, 0.12).rotation.z = 0;
  } else if (k === 15) {
    for (let i = 0; i < 3; i++) ball(o, i === 1 ? icing : mint, 0, 0.23 + i * 0.24, 0, 1.14, 0.28, 0.94);
    for (const a of [-1, 1]) box(o, icing, a * 0.18, 0.77, 0.55, 0.48, 0.08, 0.115).rotation.z = -a * 0.61;
  } else if (k === 16) {
    for (let i = 0; i < 10; i++) {
      const m = group(o);
      g.parts.push(m);
      m.position.set((i % 5 - 2) * 0.96, 0.42 + Math.floor(i / 5) * 0.85, 0);
      box(m, choc, 0, 0, 0, 0.94, 0.83, 0.27);
      box(m, standard(10245428), 0, 0, 0.16, 0.79, 0.69, 0.08);
    }
  } else {
    for (let i = -2; i <= 2; i++) {
      const a = group(o);
      g.parts.push(a);
      a.position.set(i * 0.95, 0.44, 0);
      ball(a, candy[i + 2 & 3], 0, 0, 0, 0.48, 0.48, 0.48);
      ball(a, icing, 0, 0.23, 0.35, 0.13, 0.07, 0.08);
    }
  }
  shadow(o, 0, 0.02, 0, 4.6, 1.4);
}
function sweetHit(g, d, check) {
  const { kind: k, o, side: s } = g;
  if (k === 15) {
    if (check && d < 0.9 && d > 0 && Math.abs(x) < 1.3 && lift < 0.15 && vy <= 0) {
      action = "";
      vy = 11;
    }
    o.scale.y = 1 + 0.09 * Math.sin(time * 7);
  }
  if (k === 16) {
    if (check && Math.abs(d) < 1 && (shield || action === "roll" && weight() > 0.65)) g.pop = g.at;
    const t = g.pop === g.at ? clamp((1 - d) / 4) : 0;
    g.parts.forEach((m, i) => {
      m.position.x = (i % 5 - 2) * 0.96 + (i % 2 ? 1 : -1) * t * 3;
      m.position.y = 0.42 + Math.floor(i / 5) * 0.85 + Math.sin(t * Math.PI) * 1.6;
      m.rotation.z = t * (i % 2 ? 6 : -6);
    });
    if (g.pop === g.at) return;
  }
  if (k === 17) g.parts.forEach((m, i) => {
    m.rotation.x = -d * 1.4;
    m.position.y = 0.46 + 0.24 * Math.abs(Math.sin(d * 0.43 + i));
  });
  if (!check || Math.abs(d) > 0.56) return;
  if (k === 12 && lift < 0.88 || k === 14 && !(action === "slide" && weight() > 0.73) || k === 16 || k === 17 && lift < 1.12) {
    if (!shield) {
      cause = k;
      mode = "over";
    }
  }
}
const loot = [];
const score = () => Math.max(0, Math.floor(distance - startAt)) + coins * 10;
let shield = 0, aura, crown;
function royalCrown(parent) {
  const c = group(parent);
  const gold = standard(16758036, { roughness: 0.25, emissive: 6566656, side: T.DoubleSide });
  const trim = standard(16768853, { emissive: 8933376 });
  const ruby = standard(16389688, { roughness: 0.14, emissive: 6357002 });
  const band = new T.CylinderGeometry(0.32, 0.258, 0.32, 48, 1, true);
  const p = band.attributes.position;
  for (let i = 0; i <= 48; i++) {
    const y = 0.14 + 0.19 * Math.abs(i % 8 - 4) / 4;
    p.setY(i, y - 0.16);
    if (i % 8 === 0) ball(c, trim, p.getX(i), y, p.getZ(i), 0.037, 0.037, 0.037);
  }
  band.computeVertexNormals();
  mesh(c, band, gold, 0, 0.16, 0);
  for (const h of [0.01, 0.104]) mesh(c, new T.TorusGeometry(0.265 + h * 0.12, 0.018, 8, 36), trim, 0, h, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    mesh(c, new T.OctahedronGeometry(0.055), ruby, 0.29 * Math.sin(a), 0.143, 0.29 * Math.cos(a), 1, 1.32, 1);
  }
  return c;
}
function makeSuper() {
  crown = royalCrown(body);
  crown.position.y = 0.443;
  const o = group(), gold = flat(16767541);
  mesh(o, body.geometry, standard(7378200), 0, 0, 0, 0.64, 0.64, 0.64);
  ball(o, flat(16121729), 0, 0, 0.19, 0.284, 0.427, 0.15);
  ball(o, standard(10702098), 0, -0.13, 0.33, 0.155, 0.155, 0.096);
  for (const s of [-1, 1]) ball(o, flat(3352576), s * 0.09, 0.117, 0.336, 0.032, 0.043, 0.02);
  const mini = royalCrown(o);
  mini.scale.setScalar(0.78);
  mini.position.y = 0.32;
  mesh(o, new T.TorusGeometry(0.696, 0.031, 8, 48), gold, 0, 0, 0);
  loot.unshift({ o, power: "super" });
  aura = group();
  ball(aura, flat(16763684, { transparent: true, opacity: 0.09, depthWrite: false }), 0, 0, 0, 0.93, 0.93, 0.93);
  mesh(aura, new T.TorusGeometry(0.91, 0.021, 6, 56), gold, 0, 0, 0);
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9;
    box(aura, i % 2 ? gold : icing, Math.cos(a) * 0.905, Math.sin(a) * 0.905, 0, 0.096, 0.096, 0.04).rotation.z = a + 0.78;
  }
}
function protectHUD() {
  crown.visible = aura.visible = shield > 0;
  body.material.emissive.setHex(shield ? 5521418 : 0);
  if (shield) {
    aura.position.copy(actor.position);
    aura.rotation.z = time * 2;
    aura.scale.setScalar(1.09 + 0.035 * Math.sin(time * (shield < 2 ? 20 : 7)));
  }
  const points = document.querySelector("#points");
  points.classList.toggle("protected", shield > 0);
  effectsHUD();
}
let warning = 0, quake = 0, quakeIndex = 0, sprintEnd = 0;
let sprintTime = 0, sprintDoor, exitDoor;
const firstSprint = Infinity;
let nextSprint = firstSprint;
function buildSprint() {
  sprintDoor = makeDoor(false);
  exitDoor = makeDoor(true);
}
function makeDoor(exit) {
  const door = group();
  door.visible = false;
  const violet = standard(exit ? 36472 : 7811779, { emissive: exit ? 15155 : 3215456 }), neon = flat(exit ? 12386266 : 16045823);
  for (const s of [-1, 1]) {
    box(door, violet, s * 2.41, 1.87, 0, 0.25, 3.74, 0.32);
    box(door, neon, s * 2.29, 1.86, 0.18, 0.064, 3.72, 0.05);
  }
  box(door, violet, 0, 3.38, 0, 5, 0.75, 0.32);
  if (!exit) mesh(door, plane, flat(10441215, { transparent: true, opacity: 0.17, depthWrite: false }), 0, 1.5, 0, 4.6, 3);
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.font = "bold 86px sans-serif";
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.fillText(exit ? "\u25C6  \u51FA\u53E3  \u25C6" : "\xBB  \u8D85\u7EA7\u52A0\u901F  \xBB", 384, 94);
  mesh(door, plane, flat(16777215, { map: new T.CanvasTexture(c), transparent: true }), 0, 3.38, 0.18, 4.25, 0.71);
  return door;
}
function updateSprint(dt) {
  var _a, _b, _c;
  quake = Math.max(0, quake - dt);
  if (warning > 0) {
    warning = Math.max(0, warning - dt);
    if (!warning) quake = quakeDuration;
  } else if (distance >= ((_a = mix()) == null ? void 0 : _a.quakes[quakeIndex])) {
    warning = 1.1;
    quakeIndex++;
  }
  if (sprintTime > 0) {
    sprintTime = Math.max(0, sprintEnd - distance);
  }
  if (distance >= nextSprint) {
    shield = 0;
    sprintEnd = nextSprint + sprintLength;
    nextSprint = (_c = (_b = mix()) == null ? void 0 : _b.sprints.find((m) => m > distance)) != null ? _c : Infinity;
    sprintTime = sprintEnd - distance;
  }
}
function advancedMechanismHint() {
  const stage = advancedLevels.indexOf(level);
  if (stage === 0 && nextSprint - distance <= 32 && nextSprint > distance) return "紫门会加速，绿门恢复常速！";
  if (stage === 1 && quakeIndex === 0 && mix().quakes[0] - distance <= 32) return "红色预警后，跑道会震动！";
  if (stage === 2 && firstMistAt - distance >= 27 && firstMistAt - distance <= 48) return "先记住障碍，迷雾马上来了！";
  if (stage === 3 && storms[0] - distance <= 35 && storms[0] > distance) return "龙卷风会左右移动，提前换到空道！";
  return "";
}
function effectsHUD() {
  const hint = document.getElementById("hint");
  const intro = advancedMechanismHint();
  hint.hidden = !intro || mode !== "play";
  if (intro && hint.textContent !== intro) hint.textContent = intro;
  document.getElementById("quakeAlert").hidden = warning <= 0 || mode !== "play";
  const d = nextSprint - distance;
  sprintDoor.position.z = Number.isFinite(d) ? -nextSprint - 4.2 : 0;
  sprintDoor.visible = d < 55;
  root.classList.toggle("sprintTime", sprintTime > 0);
  const seconds = (v) => (Math.ceil(v * 10) / 10).toFixed(1) + " \u79D2";
  document.querySelector("#king").textContent = shield ? "\u265B \u9738\u4F53  " + seconds(shield) : "";
  const remaining = sprintEnd - distance;
  exitDoor.visible = sprintTime > 0 && remaining < 55;
  if (exitDoor.visible) exitDoor.position.z = -distance - remaining - 4.2;
}
const coinsPerBatch = 22;
const coinSpacing = 3.2;
const firstCoinAt = 5;
const coinLanePattern = [0, -1, 0, 1];

function coinLane(at) {
  const slot = Math.round((at - startAt - firstCoinAt) / coinSpacing);
  const segment = Math.floor(Math.max(0, slot) / 3);
  return coinLanePattern[segment % coinLanePattern.length] * laneSpacing;
}

function makeLoot() {
  buildSprint();
  makeSuper();
  const gold = standard(16757504, { roughness: 0.27, emissive: 7221760 });
  const disc = new T.CylinderGeometry(0.215, 0.215, 0.074, 24), rim = new T.TorusGeometry(0.181, 0.015, 6, 24);
  for (let i = 0; i < coinsPerBatch; i++) {
    const o2 = group();
    mesh(o2, disc, gold, 0, 0, 0).rotation.x = Math.PI / 2;
    mesh(o2, rim, flat(16772210), 0, 0, 0.045);
    box(o2, cream, 0, 0, 0.045, 0.046, 0.2, 0.02);
    loot.push({ o: o2 });
  }
  const o = group(), red = standard(16066340);
  mesh(o, new T.TorusGeometry(0.31, 0.118, 10, 24, Math.PI), red, 0, 0, 0).rotation.z = Math.PI;
  for (const s of [-1, 1]) {
    box(o, red, s * 0.31, 0.12, 0, 0.235, 0.26, 0.23);
    box(o, icing, s * 0.31, 0.32, 0, 0.235, 0.15, 0.23);
  }
  mesh(o, new T.TorusGeometry(0.61, 0.018, 6, 40), flat(16770183), 0, 0, 0);
  loot.push({ o, power: true });
}
// Keep pickups outside obstacle geometry and leave space to change lanes.
let pickupHazards = [];
function safePickup(at, padding) {
  return !pickupHazards.some(hazard => Math.abs(hazard.at - at) < padding)
    && !storms.some(wind => Math.abs(wind - at) < padding);
}
function powerPosition(target, isCrown) {
  const route = mix();
  for (let offset = 0; offset <= 140; offset += 2) {
    for (const at of [target + offset, target - offset]) {
      if (at < 28 || at > lengths[level - 1] - 12 || !safePickup(at, 10)) continue;
      if (isCrown && route && route.sprints.some(start => at >= start - 5 && at <= start + sprintLength + 5)) continue;
      return at;
    }
  }
  return Infinity;
}
function resetLoot() {
  shield = coins = magnet = 0;
  const crownAt = level === endlessLevel ? 190 : level === 1 ? 118 : Math.round(lengths[level - 1] * 0.63);
  const magnetAt = level === endlessLevel ? 375 : level >= 7 ? Math.round(lengths[level - 1] * 0.22) : level % 2 ? 135 : 204;
  loot.forEach((p, i) => {
    p.at = p.power === "super" ? (hasPractice() ? Infinity : powerPosition(crownAt, true))
      : p.power ? powerPosition(magnetAt, false) : startAt + firstCoinAt + (i - 1) * coinSpacing;
    while (!p.power && !safePickup(p.at, 2.8)) p.at += coinsPerBatch * coinSpacing;
    p.lane = p.power ? 0 : coinLane(p.at);
    p.arc = 0;
    p.taken = false;
  });
}
function collect(dt) {
  var _a;
  shield = shield <= dt + 1e-9 ? 0 : shield - dt;
  magnet = magnet <= dt + 1e-9 ? 0 : magnet - dt;
  for (const p of loot) {
    if (p.at < distance - 2) {
      p.at += p.power ? Infinity : coinsPerBatch * coinSpacing;
      while (!p.power && !safePickup(p.at, 2.8)) p.at += coinsPerBatch * coinSpacing;
      p.lane = p.power ? 0 : coinLane(p.at);
      p.taken = false;
    }
    const d = p.at - distance;
    if (p.at >= lengths[level - 1] || p.taken || Math.abs(d) > 0.66) continue;
    if (!p.power && magnet > 0 || Math.abs(p.lane - x) < (p.power ? 0.92 : 0.68) && (!p.arc || Math.abs(lift - p.arc) < 1)) {
      p.taken = true;
      if (p.power === "super" && !sprintTime) {
        shield = 5;
        slip = 0;
      } else if (p.power) magnet = 3;
      else {
        coins++;
        (_a = window.playGameEffect) == null ? void 0 : _a.call(window, "coin");
      }
    }
  }
}
function hud() {
  for (const p of loot) {
    const d = p.at - distance;
    p.o.visible = p.at < lengths[level - 1] && !p.taken && d > -0.8 && d < 48;
    if (!p.o.visible) continue;
    const pull = magnet && !p.power ? smooth(1 - d / 8) : 0;
    p.o.position.set(p.lane + (x - p.lane) * pull, 0.78 + 0.09 * Math.sin(time * 5 + p.at) + lift * pull + (p.arc || 0) * (1 - pull), -p.at - 4.2);
    p.o.rotation.y = p.power ? 0.28 * Math.sin(time * 4) : Math.sin(time * 4 + p.at) * 1.23;
  }
  document.querySelector("#badge").textContent = "\u{1FA99} " + coins;
  document.querySelector("#points").textContent = score() + " \u5206" + (magnet ? "  \u{1F9F2} " + magnet.toFixed(1) + "s" : "");
  protectHUD();
}
let portal, spray, drops = [];
const foam = flat(15400959, { transparent: true, opacity: 0.85 }), aqua = standard(5629690, { transparent: true, opacity: 0.69, roughness: 0.1 });
function waterSet() {
  portal = group();
  const tile = standard(13033932, { map: tiled("tile", 1, 1) });
  for (const s of [-1, 1]) {
    box(portal, tile, s * 4.75, 4, 0, 4.5, 8, 0.48);
    box(portal, mat.chrome, s * 2.52, 2, 0, 0.15, 4, 0.66);
  }
  box(portal, tile, 0, 6, 0, 5, 4, 0.48);
  box(portal, mat.chrome, 0, 4, 0, 5.15, 0.16, 0.66);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#215954";
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#fff4c3";
  ctx.textAlign = "center";
  ctx.font = "bold 66px sans-serif";
  ctx.fillText("300 m", 256, 89);
  portal.sign = box(portal, flat(16777215, { map: new T.CanvasTexture(c) }), 0, 4.72, 0.31, 3.5, 0.88, 0.12);
  spray = group();
  const bead = new T.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 38; i++) drops.push(mesh(spray, bead, i % 3 ? foam : aqua, 0, 0, 0));
}
function scenery() {
  var _a, _b;
  const exit = (_b = (_a = mix()) == null ? void 0 : _a.cuts.find((m) => m > distance - 4.2)) != null ? _b : 0;
  portal.visible = exit > 0 && exit - distance < 66;
  portal.position.z = -exit - 4.2;
  if (portal.visible && portal.mark !== exit) {
    portal.mark = exit;
    const map = portal.sign.material.map, ctx = map.image.getContext("2d");
    ctx.fillStyle = "#215954";
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = "#fff4c3";
    ctx.fillText(exit + " m", 256, 89);
    map.needsUpdate = true;
  }
  const wet = wetAt(distance);
  shade.visible = !wet;
  spray.visible = wet && lift < 0.42;
  if (!wet) return;
  actor.position.y -= 0.17 + 0.05 * Math.sin(time * 14);
  spray.position.set(x, 0, -distance - 4.2);
  drops.forEach((b, i) => {
    const t = (time * 2.8 + i * 0.618) % 1, r = 0.018 + 0.034 * (1 - t);
    b.scale.set(r, r * 1.7, r);
    b.position.set((i % 2 ? 1 : -1) * (0.31 + t * (0.34 + i % 5 * 0.11)), 0.01 + 4 * t * (1 - t) * (0.08 + 0.07 * (i % 6) + landing * 2), t * 1.65 - 0.19);
  });
}
const whirlpool = { offset: 0.4, radius: 0.98, margin: 0.12 };
function waterGate(g) {
  const { o, kind, side } = g;
  const gold = standard(16764426, { roughness: 0.29 });
  if (kind === 6) {
    for (let i = -1; i <= 1; i++) {
      box(o, green, i * 1.57, 0.073, 0, 1.53, 0.2, 1.02);
      box(o, standard(16759842, { map: speckle("#fff6bf", 1200) }), i * 1.57, 0.38, 0, 1.53, 0.45, 1.02);
    }
  } else if (kind === 7) {
    const curve = new T.CatmullRomCurve3([[2.48, 0], [2.48, 2.45], [2.17, 2.82], [1.57, 2.74], [1.42, 2.41]].map(([x2, y]) => new T.Vector3(side * x2, y, 0)));
    mesh(o, new T.TubeGeometry(curve, 22, 0.125, 12), metal, 0, 0, 0);
    const flow = new T.CatmullRomCurve3([[1.42, 2.44], [1.2, 1.53], [0.43, 0.62], [-0.63, 0]].map(([x2, y]) => new T.Vector3(side * x2, y, 0)));
    mesh(o, new T.TubeGeometry(flow, 20, 0.25, 12), aqua, 0, 0, 0);
    for (let i = 0; i < 12; i++) g.parts.push(ball(o, foam, 0, 0, 0, 0.056, 0.08, 0.05));
    g.flow = flow;
    ball(o, aqua, side * 0.57, 0.022, 0, 1.77, 0.075, 0.78);
    for (let j = 0; j < 15; j++) ball(o, foam, side * (0.57 + 1.56 * Math.cos(j * 0.42)), 0.061, 0.62 * Math.sin(j * 0.42), 0.19, 0.06, 0.105);
  } else if (kind === 8) {
    const skin = standard(4486680), inside = standard(14151029);
    for (const [r, m, z] of [[1.57, skin, 0], [1.48, inside, 0.035], [1.19, skin, 0]]) {
      mesh(o, new T.RingGeometry(r - 0.34, r + 0.34, 64, 1, 0, Math.PI), m, 0, 0, z, 1.25, 1, 1);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i + 0.5) * Math.PI / 16;
      ball(o, cream, 1.49 * Math.cos(a), 1.2 * Math.sin(a), 0.08, 0.055, 0.119, 0.035).rotation.z = a - 1.57;
    }
  } else if (kind === 9) {
    ball(o, gold, 0, 0.28, 0, 0.91, 0.54, 0.77);
    ball(o, gold, 0, 0.99, 0.15, 0.61, 0.56, 0.56);
    ball(o, standard(16741385), 0, 0.88, 0.68, 0.34, 0.108, 0.23);
    for (const s of [-1, 1]) {
      ball(o, flat(3416078), s * 0.24, 1.09, 0.65, 0.07, 0.085, 0.054);
      ball(o, foam, s * 0.226, 1.12, 0.695, 0.02, 0.024, 0.02);
      ball(o, gold, s * 0.79, 0.4, 0, 0.23, 0.28, 0.49);
    }
  } else if (kind === 10) {
    for (let i = 0; i < 19; i++) {
      const r = 0.35 + 0.08 * (i % 3);
      const b = ball(o, aqua, (i % 7 - 3) * 0.7, Math.floor(i / 7) * 0.51 + 0.24, 0.16 * Math.sin(i), r, r, r);
      ball(b, foam, -0.32, 0.53, 0.76, 0.18, 0.12, 0.08);
    }
  } else {
    o.scale.setScalar(whirlpool.radius / 1.28);
    mesh(o, new T.CircleGeometry(1.28, 44), flat(1271424), 0, 0.014, 0).rotation.x = -Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const r = 0.16 + 0.2 * i;
      const ring = mesh(o, new T.TorusGeometry(r, 0.038, 6, 34, 4.88), foam, 0, 0.04, 0);
      ring.rotation.x = -Math.PI / 2;
      ring.rotation.z = i;
    }
  }
}
function waterHit(g, d, check) {
  const { kind, o, side } = g;
  o.position.y = 0.034 * Math.sin(time * 5 + kind);
  if (kind === 7) g.parts.forEach((b, i) => {
    b.position.copy(g.flow.getPoint((time * 2 + i / 12) % 1));
    b.position.z = 0.24;
  });
  if (kind === 9) {
    o.rotation.z = 0.09 * Math.sin(time * 6);
  }
  if (kind === 10) {
    if (check && Math.abs(d) < 0.94 && (shield || action === "roll" && weight() > 0.65)) g.pop = g.at;
    const burst = g.pop === g.at;
    o.scale.setScalar(burst ? 1 + clamp((1 - d) / 2) : 1);
    o.visible = !burst || d > 0.1;
    if (burst) return;
  }
  if (kind === 11) {
    o.position.x = side * whirlpool.offset;
    o.position.y = 0;
    o.rotation.y = time * 6;
  }
  if (!check) return;
  const hit = kind === 6 ? Math.abs(d) < 0.54 && lift < 0.64 : kind === 7 ? Math.abs(d) < 0.95 && side * x > -1.28 : kind === 9 ? Math.abs(d) < 1.02 && Math.abs(x) < 1.42 : kind === 8 ? Math.abs(d) < 0.4 && !(action === "slide" && weight() > 0.73) : kind === 10 ? Math.abs(d) < 0.55 : kind === 11 ? lift < 0.45 && Math.hypot(x - o.position.x, d) < whirlpool.radius - whirlpool.margin : false;
  if (hit) {
    if (!shield) {
      cause = kind;
      mode = "over";
    }
  }
}
function gate(kind, at, side = 1) {
  const o = group(), g = { o, kind, at, side, parts: [] };
  gates.push(g);
  if (kind >= 12) return sweetGate(g);
  if (kind >= 6) return waterGate(g);
  const wood = mat.rim;
  if (kind === 0) {
    const drum = group(o);
    g.drum = drum;
    drum.position.y = 0.405;
    rod(drum, standard(16042401, { map: tex.wood }), 0, 0, 0, 2.71, 0.405);
    rod(drum, wood, 0, 0, 0, 4.35, 0.105);
    for (const j of [-1, 1]) ball(drum, wood, j * 1.9, 0, 0, 0.415, 0.18, 0.18);
    const flour = flat(16775391, { transparent: true, opacity: 0.79 });
    const powder = new T.InstancedMesh(new T.SphereGeometry(1, 4, 3), flour, 750), tmp = new T.Object3D();
    for (let i = 0; i < 750; i++) {
      tmp.position.set((Math.random() - 0.5) * 4, 0.017, (Math.random() - 0.5) * 1.4);
      tmp.scale.setScalar(6e-3 + 0.017 * Math.random());
      tmp.updateMatrix();
      powder.setMatrixAt(i, tmp.matrix);
    }
    o.add(powder);
    const dust = new T.InstancedMesh(new T.SphereGeometry(1, 4, 3), flour, 580);
    for (let i = 0; i < 580; i++) {
      const a = Math.random() * 6.283;
      tmp.position.set((Math.random() - 0.5) * 2.68, 0.405 * Math.sin(a), 0.405 * Math.cos(a));
      tmp.scale.setScalar(4e-3 + 0.014 * Math.random());
      tmp.updateMatrix();
      dust.setMatrixAt(i, tmp.matrix);
    }
    drum.add(dust);
  } else if (kind === 1) {
    for (let j of [-1, 1]) {
      const arm = group(o);
      arm.position.y = 0.83;
      g.parts.push(arm);
      box(arm, wood, 1.16, 0, 0, 2.32, 0.19, 0.38);
      ball(arm, cream, 1.75, 0, 0, 1.09, 0.235, 0.265);
      for (let k = 0; k < 7; k++) ball(arm, cream, 0.93 + k * 0.28, -j * 0.14, 0, 0.19, 0.133, 0.225);
    }
    ball(o, wood, 0, 0.83, 0, 0.36, 0.36, 0.32);
    ball(o, metal, 0, 0.83, 0.32, 0.09, 0.09, 0.044);
  } else if (kind === 2) {
    const blade = group(o);
    g.blade = blade;
    g.warning = floor(o, flat(16730141, { transparent: true, opacity: 0.6 }), 0, 0.024, 0, 4.8, 0.24);
    const surface2 = document.createElement("canvas");
    surface2.width = 512;
    surface2.height = 96;
    const ctx = surface2.getContext("2d"), shine = ctx.createLinearGradient(0, 0, 512, 74);
    ["#8d8177", "#dee1e0", "#fff8ea", "#c2b7aa", "#91867c", "#f7ecdb", "#aeaba7"].forEach((c, i) => shine.addColorStop(i / 6, c));
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, 512, 96);
    const steelMap = new T.CanvasTexture(surface2);
    steelMap.colorSpace = T.SRGBColorSpace;
    const steel = flat(16777215, { map: steelMap });
    box(blade, steel, 0, 0.56, 0, 4.95, 1.02, 0.15);
    box(blade, standard(16774365), 0, 0.056, 0, 4.95, 0.112, 0.16);
    box(blade, metal, 0, 1.08, 0, 5, 0.06, 0.18);
    box(blade, standard(5777686), side * 2.85, 0.9, 0, 1.65, 0.38, 0.27);
    for (const x2 of [2.17, 2.5, 2.83]) ball(blade, metal, side * x2, 0.9, 0.14, 0.06, 0.06, 0.022);
    ball(blade, standard(4273451), -side * 2.16, 0.85, 0.08, 0.105, 0.105, 0.012);
    blade.children.forEach((m) => {
      m.material = m.material.clone();
      m.material.transparent = true;
    });
  } else if (kind === 3) {
    g.pan = group(o);
    rod(g.pan, wood, -2, 0.12, 0, 2, 0.15);
    rod(g.pan, metal, -1.12, 0.12, 0, 0.38, 0.16);
    for (let i = -2; i <= 2; i++) box(g.pan, metal, i * 0.42, 0.12, 0, 0.28, 0.09, 1.67);
    for (let i of [-1, 1]) box(g.pan, metal, 0, 0.12, i * 0.77, 1.98, 0.1, 0.24);
  } else if (kind === 4) {
    const geo = new T.SphereGeometry(1, 40, 30), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const r = 0.51 * (1 - 0.19 * p.getY(i));
      p.setXYZ(i, p.getX(i) * r, p.getY(i) * 0.71, p.getZ(i) * r);
    }
    geo.computeVertexNormals();
    g.egg = mesh(o, geo, standard(16777215, { map: speckle("#ffefda", 720) }), 0, 0.6, 0);
    g.row = [g.egg, g.egg.clone(), g.egg.clone()];
    o.add(...g.row.slice(1));
    g.row.forEach((e, i) => {
      e.position.x = (i - 1) * 1.48;
      shadow(o, e.position.x, 0, 0, 1.55, 1);
    });
    const spill = group(o);
    g.spill = spill;
    for (let i = 0; i < 4; i++) {
      const shell = mesh(spill, new T.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, 1.23), cream, (i % 2 ? 1 : -1) * (0.47 + 0.09 * i), 0.08, 0.36 * Math.sin(i * 2));
      shell.rotation.z = i * 1.13;
    }
    ball(spill, standard(16178075, { transparent: true, opacity: 0.73 }), 0, 0.018, 0, 0.79, 0.035, 0.54);
    ball(spill, standard(16755210, { roughness: 0.21 }), 0, 0.046, 0, 0.34, 0.155, 0.32);
  } else {
    const whisk = group(o);
    g.whisk = whisk;
    whisk.position.y = 1.36;
    const red = standard(12789262, { roughness: 0.19 });
    box(o, red, -0.22, 0.74, 0, 0.89, 1.48, 1);
    ball(o, red, -0.22, 1.44, 0, 0.46, 0.42, 0.52);
    box(o, metal, -0.22, 1.13, 0, 0.92, 0.12, 1.04);
    box(o, red, -0.22, 0.11, 0, 1.23, 0.22, 1.28);
    rod(whisk, metal, 0.38, 0, 0, 0.85, 0.145);
    for (let i = 0; i < 5; i++) {
      const curve = new T.CatmullRomCurve3([[0.7, 0], [1.75, 0.47], [2.85, 0.36], [3.15, 0], [2.85, -0.36], [1.75, -0.47], [0.7, 0]].map(([a, b]) => new T.Vector3(a, b, 0)));
      mesh(whisk, new T.TubeGeometry(curve, 36, 0.036, 6, false), metal, 0, 0, 0).rotation.x = i * Math.PI / 5;
    }
  }
  if (kind === 1 || kind === 2 || kind === 4 || kind === 5) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const pen = c.getContext("2d");
    pen.lineCap = "round";
    pen.strokeStyle = kind === 1 ? "#ffe650" : "#fff7db";
    pen.lineWidth = 8;
    for (let i = 0; i < 3; i++) {
      const a = -1.25 + 0.52 * i;
      pen.beginPath();
      pen.moveTo(12 + 40 * Math.cos(a), 116 + 40 * Math.sin(a));
      pen.lineTo(12 + 83 * Math.cos(a), 116 + 83 * Math.sin(a));
      pen.stroke();
    }
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    g.fx = mesh(o, plane, flat(16777215, { map, transparent: true, depthWrite: false }), kind === 1 ? 2.77 : kind === 5 ? 3.1 : 0.42, kind === 1 ? 1.55 : kind === 2 ? 0.26 : 1.07, 0.31, 0.72, 0.72);
  }
  g.shadow = shadow(o, kind === 1 || kind === 5 ? 1.36 : 0, 0, 0, kind === 4 ? 1.7 : kind === 2 ? 5 : 4.1, 1.14);
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
let slip = 0;
const cruise = (m) => 13 + 8 * (1 - Math.exp(-m / 220));
function stagePace(n) {
  const previousLevel = n > 6 ? n - 1 : n;
  return n === 6 ? 1.08 : n === 1 ? 0.80 : previousLevel <= 6 && previousLevel % 2 ? 0.86 : 0.9025;
}
function speed() {
  const track = stageTrack(level);
  const thirdStage = track.at(-2);
  const fasterStage = track !== advancedLevels &&
    (level === track.at(-1) || (track !== basicTracks[0] && level === thirdStage));
  const pace = level === endlessLevel ? Math.min(1.42, 0.92 + distance / 2500) :
    fasterStage ? stagePace(thirdStage) * 1.12 : stagePace(level);
  const modeSpeed = track === advancedLevels && level !== endlessLevel ? 1.2 : 1;
  return modeSpeed * pace * (cruise(distance) + (slip ? 4 : 0)) * (sprintTime > 0 ? 1.55 : 1);
}
let horizon = 0;
const recent = [];
const routes = [
  [0, -1, 0, 2, 1, 4, 3, 0, -1, 2, 0, 4, 1, 0, 3, 2],
  [1, 2, 4, 0, -1, 5, 3, 0, 2, 1, 4, -5, 0, -1, 2, 4, 5, 0, 3, 1, -1, 4, 2, 0, 5, 1, 4, 0, 2, 5, 0, 4],
  [3, 0, 2, 1, 3, 4, 0, -1, 2, 3, 0, 4, 1, 2, 0, 3],
  [0, -1, 2, 4, 5, 3, 0, 1, 4, -5, 2, 0, -1, 5, 4, 3, 2, 1, 0, -5, 4, -1, 2, 0, 3, 5, 1, 4, 0, 2, -5, 0],
  [0, 3, 2, 0, 4, 1, 3, 0, 2, -1, 4, 0, 3, 2, 4, 0],
  [1, 0, 2, 4, 5, 3, 0, -1, 2, 5, 4, 0, 1, 2, -1, 4, 3, 5, 0, 2, 1, 4, 0, 5, -1, 2, 4, 3, 0, 5, 4, 2],
  [2, 3, 5, 0, 1, 4, -2, 3, -1, 5, 0, 2, 4, 3],
  [0, 2, 3, 4, -1, 5, -2, 0, 3, 1, -0, 4, 5, 3, -1, 2, 4, 3, 0, 1, 5, -2, 3, 4, 1, 0]
];
let itinerary = [];
let firstMistAt = Infinity;
let endlessSection = 0;
function extendEndlessCourse() {
  pickupHazards = pickupHazards.filter(hazard => hazard.at >= distance - 10);
  while (endlessSection * endlessSectionLength < distance + 500) {
    const start = endlessSection * endlessSectionLength;
    const zone = endlessSection % 3;
    const layouts = routes[zone * 2 + 1];
    const gap = Math.max(22, 35 - endlessSection);
    for (let i = 0, at = start + 30; at < start + endlessSectionLength - 24; i++, at += gap) {
      const id = layouts[(endlessSection * 3 + i) % layouts.length];
      const kind = zone * 6 + Math.abs(id);
      if (kind === 13) continue;
      const gate = {at, kind, side: id < 0 ? -1 : 1};
      itinerary.push(gate);
      pickupHazards.push(gate);
    }
    endlessSection++;
  }
}
function resetCourse() {
  var _a;
  const zone = themeAt(0);
  let at = courseNumber() % 2 ? 32 : 27;
  itinerary = [];
  firstMistAt = Infinity;
  if (level === endlessLevel) {
    endlessSection = 0;
    pickupHazards = [];
    storms = [];
    extendEndlessCourse();
    return;
  }
  if (level === 7) {
    itinerary = [12, 14, 16, 12, 14, 16].map((kind, i) => ({at: 29 + i * 28, kind, side: 1}));
  } else if (level <= 3) {
    const layouts = [
      [[29,0],[69,2],[109,0],[150,2],[178,0]],
      [[33,4],[75,2],[114,1],[155,4],[202,0],[245,2],[275,4]],
      [[33,0],[78,4],[120,2],[162,0],[208,1],[253,4]]
    ];
    itinerary = layouts[level - 1].map(([at, kind]) => ({at, kind, side:1}));
  } else if (level === 6) {
    itinerary = [9, 7, 10, 8, 11, 6, 7, 10, 11, 8, 9, 10].map((kind, i) => (
      {at: 28 + i * 22, kind, side: i % 2 ? -1 : 1}
    ));
  } else if (courseNumber() >= 7) buildMixed();
  else for (let i = 0; at < lengths[level - 1] - 16; i++) {
    const seq = routes[courseNumber() - 1], id = seq[i % seq.length];
    const kind = zone * 6 + Math.abs(id);
    if (at + (kind === 19 || kind === 23 ? 33 : 16) > lengths[level - 1]) break;
    if (kind !== 13) itinerary.push({ kind, at, side: id < 0 || Object.is(id, -0) ? -1 : 1 });
    at += courseNumber() % 2 ? 28 : kind % 6 === 3 ? 29 : [24, 22, 23, 24][i % 4];
  }
  storms = ((_a = mix()) == null ? void 0 : _a.winds) || [];
  itinerary = itinerary.filter((e) => !storms.some((m) => Math.abs(m - e.at) < (e.kind === 4 ? 34 : 25)));
  if (courseNumber() >= 9) {
    let lastMist = -Infinity;
    for (const e of itinerary) {
      if (e.at < 85 || e.at - lastMist < 240 || ![0, 2, 8, 10, 12, 14, 16].includes(e.kind)) continue;
      if (mix().quakes.some((q) => e.at > q - 15 && e.at < q + 120) || mix().sprints.some((m) => Math.abs(e.at - m) < 40 || Math.abs(e.at - m - sprintLength) < 40)) continue;
      e.misty = true;
      firstMistAt = Math.min(firstMistAt, e.at);
      lastMist = e.at;
    }
  }
  pickupHazards = itinerary.slice();
}
function placeCourse() {
  var _a;
  while (itinerary.length && itinerary[0].at < distance + 64) {
    const e = itinerary[0];
    const candidates = gates.filter((g) => g.kind === e.kind && g.at < distance - (e.kind === 19 || e.kind === 23 ? 29 : 8));
    const pick = (_a = candidates.find((g) => g.side === e.side)) != null ? _a : [0, 2, 3, 4, 6, 8, 9, 10, 12, 14, 15, 16, 17, 20, 21, 23].includes(e.kind) ? candidates[0] : null;
    if (!pick) break;
    pick.misty = e.misty;
    pick.at = e.at;
    itinerary.shift();
  }
}
function schedule(reset = false) {
  var _a, _b, _c;
  if (reset) {
    warning = quake = quakeIndex = sprintEnd = sprintTime = 0;
    nextSprint = (_b = (_a = mix()) == null ? void 0 : _a.sprints[0]) != null ? _b : Infinity;
    horizon = startAt;
    recent.length = 0;
    for (const g of gates) {
      delete g.launch;
      delete g.pop;
      g.at = -Infinity;
      g.o.visible = false;
      (_c = g.row) == null ? void 0 : _c.forEach((e) => delete e.struck);
    }
  }
  if (reset) {
    resetCourse();
    resetLoot();
    collect(0);
  }
  if (level === endlessLevel) extendEndlessCourse();
  placeCourse();
}
function updateGate(g, check) {
  const { kind, o, side } = g;
  const at = g.at;
  const d = at - distance;
  g.remaining = d < -0.72 ? Infinity : d;
  const depth = kind === 4 ? d * 1.59 : d;
  o.visible = d > (kind === 21 ? -8 : kind === 19 || kind === 23 ? -29 : kind === 22 ? -14 : -3.95) && d < 58;
  if (!o.visible) return;
  o.position.set(0, 0, -distance - 4.2 - depth);
  if (kind >= 12) return sweetHit(g, d, check);
  if (kind >= 6) return waterHit(g, d, check);
  let hit = false;
  if (g.fx) {
    g.fx.visible = d < (kind === 1 ? 33 : 11) && d > -0.5;
    g.fx.material.opacity = 0.73 + 0.27 * Math.sin(time * 17);
  }
  if (kind === 0) {
    g.drum.rotation.x = distance * 2.4;
    hit = Math.abs(d) < 0.48 && lift < 0.77;
  } else if (kind === 1) {
    const reach = clamp((speed() * 0.71 - d) / (speed() * 0.29)) * clamp((d + 3.65) / 2.3);
    o.scale.x = -side * o.scale.y;
    o.position.x = side * (3.87 - 1.74 * reach);
    const angle = 0.044 + 0.244 * clamp((Math.abs(d) - 0.19) / 1.55);
    g.parts.forEach((a, i) => a.rotation.z = (i ? 1 : -1) * angle);
    hit = Math.abs(d) < 0.54 && side * x > side * o.position.x - 3.15 && lift < 1.22;
  } else if (kind === 2) {
    const fall = smooth((0.58 - d / cruise(at)) / 0.44);
    g.blade.scale.y = 0.65;
    g.blade.position.y = 1.01 + 1.67 * (1 - fall) - smooth((-d - 0.45) / 0.94);
    g.blade.children.forEach((m) => m.material.opacity = 1 - smooth((-d - 0.15) / 1.09));
    g.blade.visible = d > -1.24;
    g.warning.material.opacity = clamp((9 - d) / 4) * (0.55 + 0.34 * Math.sin(time * 15));
    g.fx.position.set(-side * 1.89, g.blade.position.y + 0.03, 0.2);
    hit = Math.abs(d) < 0.36 && !(action === "slide" && weight() > 0.76);
  } else if (kind === 3) {
    g.pan.rotation.y = -0.37;
    g.pan.rotation.x = -0.52 * clamp((0.5 - d) / 1.24);
    if (check && d < 0.49 && d > 0 && Math.abs(x) < 1.24 && lift < 0.18 && vy <= 0) vy = 10.5;
  } else if (kind === 4) {
    g.shadow.visible = false;
    const a = -d * 0.59 / 0.61;
    for (const [i, e] of g.row.entries()) {
      const lane = (i - 1) * 1.48;
      const near = Math.abs(x - lane) < 0.91;

      const kicked = e.struck === at;
      const k = kicked ? clamp((0.94 - depth) / 4) : 0;
      e.rotation.set(a + i * 1.4, 0, k * 6);
      e.position.set(lane + (Math.sign(lane) || side) * k * 3, Math.hypot(0.71 * Math.cos(e.rotation.x), 0.51 * Math.sin(e.rotation.x)) + Math.sin(k * Math.PI) * 1.3, 0);
      if (!kicked && near && Math.abs(depth) < 0.68 && lift < .86) hit = true;
    }
    g.spill.position.set(side * 0.68, 0, depth - d - 1.45);
    g.spill.scale.set(1.64, 1, 1.22);
    if (!shield && check && Math.abs(d + 1.45) < 0.66 && Math.abs(x - side * 0.68) < 1.3 && lift < 0.12) slip = 0.72;
  } else {
    o.scale.x = -side * o.scale.y;
    o.position.x = side * (2.33 + 0.33 * Math.sin(d * 0.68));
    g.whisk.rotation.x = time * 11;
    hit = Math.abs(d) < 0.65 && side * x > side * o.position.x - 3.46;
  }
  if (check && hit) {
    if (!shield) {
      cause = kind;
      mode = "over";
    }
  }
}
const taughtObstacles = new Set();
const obstacleControls = [
  "jump", "stick", "slide", null, "jump", "stick",
  "jump", "stick", "slide", "stick", "roll", "stick",
  "jump", null, "slide", null, "roll", "jump"
];
const actionGuide = document.createElement("div");
actionGuide.className = "run-action-guide";
actionGuide.hidden = true;
actionGuide.setAttribute("role", "status");
root.appendChild(actionGuide);
let guidedGate = null;

function clearActionGuide() {
  guidedGate = null;
  actionGuide.hidden = true;
}

let swipeLane = 0;
let trainingWait = null;
const trainingPassed = new Set();

const hasPractice = () => level <= 2 || level === 4 || level === 7;

function isSafeDodgeLane(gate, lane = swipeLane) {
  return obstacleControls[gate.kind] === "stick" &&
    (gate.kind === 9 ? lane !== 0 : lane === -gate.side);
}

function updateActionGuide() {
  if (!hasPractice()) return;
  if (guidedGate && (distance > guidedGate.at + 2 || isSafeDodgeLane(guidedGate))) clearActionGuide();
  if (guidedGate) return;
  const pace = speed();
  const next = trainingWait || gates.find(gate => {
    const id = obstacleControls[gate.kind];
    const ahead = gate.at - distance;
    const lookAhead = level === 1 ? 8 : pace * (id === "stick" ? 0.72 : 0.42);
    return id && !taughtObstacles.has(gate.at) && !isSafeDodgeLane(gate) && ahead > 0 && ahead <= lookAhead;
  });
  if (!next) return;
  const id = obstacleControls[next.kind];
  if (id !== "stick") taughtObstacles.add(next.at);
  guidedGate = next;
  const dodgeDirection = id === "stick" ? (next.side > 0 ? "left" : "right") : null;
  actionGuide.dataset.direction = dodgeDirection || id;
  const hazard = {1:"夹子", 5:"搅蛋器", 7:"水柱", 9:"小黄鸭", 11:"漩涡"}[next.kind];
  const instructions = {jump:"上滑跳跃", slide:"下滑滑铲", roll:"点左下角撞击", stick:(dodgeDirection === "left" ? "左" : "右") + "滑躲" + hazard};
  actionGuide.innerHTML = '<span class="gesture-label">' + instructions[id] + '</span>' + gestureMotion(dodgeDirection || id);
  actionGuide.hidden = false;
}

function upcomingPractice() {
  if (!hasPractice()) return null;
  return gates.find(gate => {
    const id = obstacleControls[gate.kind];
    const ahead = gate.at - distance;
    const stopAhead = level === 1 ? 3.4 : speed() * (id === "stick" ? 0.55 : 0.4);
    return id && ahead > 0 && ahead <= stopAhead && !trainingPassed.has(gate.at) && !isSafeDodgeLane(gate);
  });
}
function step(dt) {
  var _a;
  if (trainingWait) return;
  const practice = upcomingPractice();
  if (practice && !lift && !vy && !action) {
    trainingWait = practice;
    return;
  }
  time += dt;
  slip = Math.max(0, slip - dt);
  const targetX = swipeLane * laneSpacing;
  x += (targetX - x) * (1 - Math.exp(-dt * 19));
  move = (targetX - x) * 2.5;
  distance = Math.min(lengths[level - 1], distance + dt * speed());
  updateSprint(dt);
  schedule();
  collect(dt);
  if (distance >= lengths[level - 1]) {
    mode = "finish";
    release();
    return;
  }
  landing = Math.max(0, landing - dt);
  if (action && (age += dt) >= 0.78) {
    action = "";
    age = 0;
  }
  const wasAir = lift > 0;
  vy -= 24 * dt;
  lift = Math.max(0, lift + vy * dt);
  if (!lift) {
    vy = 0;
  }
  if (wasAir && !lift) {
    landing = 0.16;
    (_a = window.playGameEffect) == null ? void 0 : _a.call(window, "land");
  }
  if (lift > 0) {
    action = "";
    age = 0;
  }
  if (bufferedAction) {
    if (time > bufferedAction.expires) clearBufferedAction();
    else if (!lift && !vy && !action) act(bufferedAction.id);
  }
  gates.forEach((g) => updateGate(g, true));
  checkWind();
}
function jump() {
  var _a;
  if (mode === "play" && lift === 0 && !action && !vy) {
    vy = 9.05;
    (_a = window.playGameEffect) == null ? void 0 : _a.call(window, "jump");
  }
}
function pause() {
  if (mode === "play") pauseComics();
}
document.querySelector("#pause").onclick = pause;
const buttons = [...document.querySelectorAll("nav button")];
let bufferedAction = null;
function clearBufferedAction() {
  bufferedAction = null;
}
function act(id) {
  var _a;
  if (mode !== "play" || (id === "roll" && themeAt(distance) === 0)) return;
  if (trainingWait) {
    if (obstacleControls[trainingWait.kind] !== id) return;
    trainingPassed.add(trainingWait.at);
    trainingWait = null;
  } else if (hasPractice() && !lift && !vy && !action) {
    const upcoming = gates.find(g => g.at > distance && g.at - distance <= 5 && obstacleControls[g.kind] === id);
    if (upcoming) trainingPassed.add(upcoming.at);
  }
  if (lift || vy || action) {
    bufferedAction = {id, expires: time + 0.18};
    return;
  }
  clearBufferedAction();
  if (id === "jump") return jump();
  action = id;
  age = 0;
  (_a = window.playGameEffect) == null ? void 0 : _a.call(window, id);
}
buttons.forEach((b) => {
  if (window.PointerEvent) {
    b.onpointerdown = event => {
      if (event.button === 0) act(b.id);
    };
  } else {
    b.addEventListener("touchstart", event => {
      event.preventDefault();
      act(b.id);
    }, {passive: false});
  }
  b.onclick = (e) => {
    if (!e.detail || !window.PointerEvent) act(b.id);
  };
});
let swipe = null;
function release() { swipe = null; }
function beginSwipe(id, x, y, target) {
  if (mode !== "play" || swipe || target.closest("button")) return;
  swipe = {id, x, y, used:false};
}
function changeLane(direction) {
  if (trainingWait && obstacleControls[trainingWait.kind] !== "stick") return;
  swipeLane = clamp(swipeLane + direction, -1, 1);
  if (trainingWait && isSafeDodgeLane(trainingWait)) {
    trainingWait = null;
    clearActionGuide();
  }
}
function moveSwipe(id, x, y) {
  if (!swipe || id !== swipe.id || swipe.used || mode !== "play") return;
  const dx = x - swipe.x, dy = y - swipe.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 23) return;
  swipe.used = true;
  if (Math.abs(dx) > Math.abs(dy)) changeLane(Math.sign(dx));
  else act(dy < 0 ? "jump" : "slide");
}
if (window.PointerEvent) {
  root.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    beginSwipe(e.pointerId, e.clientX, e.clientY, e.target);
    if (swipe && swipe.id === e.pointerId) root.setPointerCapture(e.pointerId);
  });
  root.addEventListener("pointermove", e => moveSwipe(e.pointerId, e.clientX, e.clientY));
  root.addEventListener("pointerup", e => {
    moveSwipe(e.pointerId, e.clientX, e.clientY);
    if (swipe && swipe.id === e.pointerId) release();
  });
  ["pointercancel","lostpointercapture"].forEach(type => root.addEventListener(type,e=>{
    if (swipe && swipe.id === e.pointerId) release();
  }));
} else {
  root.addEventListener("touchstart", e => {
    const t=e.changedTouches[0];beginSwipe(t.identifier,t.clientX,t.clientY,e.target);
  }, {passive:true});
  root.addEventListener("touchmove", e => {
    if (!swipe) return;
    e.preventDefault();
    Array.from(e.changedTouches).forEach(t=>moveSwipe(t.identifier,t.clientX,t.clientY));
  }, {passive:false});
  for (const type of ["touchend", "touchcancel"]) {
    root.addEventListener(type, e => {
      if (swipe && Array.from(e.changedTouches).some(t => t.identifier === swipe.id)) release();
    });
  }
}
addEventListener("keydown", e => {
  if (e.code === "Escape") {pause();return;}
  if (mode !== "play" || e.repeat) return;
  if (["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Space","KeyX"].indexOf(e.code) < 0) return;
  e.preventDefault();
  if (e.code === "ArrowLeft") changeLane(-1);
  if (e.code === "ArrowRight") changeLane(1);
  if (e.code === "ArrowUp" || e.code === "Space") act("jump");
  if (e.code === "ArrowDown") act("slide");
  if (e.code === "KeyX") act("roll");
});
addEventListener("blur", () => {
  keys.clear();
  drag = null;
  pause();
});
function frame(t) {
  let dt = clamp((t - last) / 1e3, 0, 0.075);
  last = t;
  if (mode === "play") {
    while (dt > 0 && mode === "play") {
      const delta = Math.min(dt, 0.01);
      step(delta);
      dt -= delta;
    }
    render();
    if (mode === "play") {
      if (courseNumber() >= 7) root.classList.toggle("no-impact", themeAt(distance) === 0);
      updateActionGuide();
    }
    if (mode === "over") result(false);
  } else if (mode === "finish") {
    finishAge += dt;
    time += dt;
    render();
    if (finishAge > 1.1) result(true);
  }
  requestAnimationFrame(frame);
}
let mapReady = false, pendingStart = null;
async function boot() {
  if (!renderer) throw Error("\u5F53\u524D\u8BBE\u5907\u65E0\u6CD5\u542F\u52A8 3D \u6E32\u67D3");
  panel.onclick = null;
  home();
  let saveTimer;
  const progress = Promise.race([
    readProfile(),
    new Promise(resolve => {
      saveTimer = setTimeout(resolve, 2400);
    })
  ]).then(() => clearTimeout(saveTimer));
  const textures = Promise.all("oats nuts tools basil cloth wood tile window water berry lemon tap".split(" ").map(async (k) => {
    tex[k] = await loader.loadAsync("compact/" + k + ".webp");
    tex[k].colorSpace = T.SRGBColorSpace;
    if (tex[k].image.width * tex[k].image.height < 3e5) renderer.initTexture(tex[k]);
  }));
  let textureTimer;
  try {
    await Promise.race([textures, new Promise((_, reject) => {
      textureTimer = setTimeout(() => reject(Error("地图资源加载超时")), 12000);
    })]);
  } finally {
    clearTimeout(textureTimer);
  }
  prepare();
  avocado();
  waterSet();
  for (let kind = 0; kind < 18; kind++) if (kind !== 13) for (const side of [-1, 1]) gate(kind, -Infinity, side);
  makeLoot();
  makeFinish();
  distance = startAt;
  schedule(true);
  addEventListener("resize", render);
  render();
  notice.remove();
  await progress;
  mapReady = true;
  if (pendingStart?.isConnected) startRun();
  else if (mode === "map-loading") atlas();
  else if (mode === "home") home();
  pendingStart = null;
  requestAnimationFrame(frame);
}
boot().catch((e) => {
  panel.onclick = null;
  if (!notice.isConnected) root.appendChild(notice);
  notice.textContent = renderer ? "\u8D44\u6E90\u52A0\u8F7D\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5" : "\u5F53\u524D\u8BBE\u5907\u65E0\u6CD5\u542F\u52A8 3D \u6E32\u67D3";
  panel.innerHTML = "<button>\u91CD\u65B0\u52A0\u8F7D</button>";
  panel.firstChild.onclick = () => location.reload();
  console.error(e);
});
