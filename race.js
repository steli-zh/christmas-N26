// Final level: a Christmas race with a "share or steal" choice at every gate.
import * as THREE from "./three.min.js?v=6";

const LANE = 2.4, LENGTH = 1250, GATES = [250, 520, 790, 1060];
const POINTS = { present: 5, star: 20, crash: -20, first: 50 };
// The classic prisoner's dilemma: [you, rival]
export const DEALS = {
  "share-share": [120, 120],
  "steal-share": [200, 0],
  "share-steal": [0, 200],
  "steal-steal": [20, 20]
};

// ---------- Rules (no drawing) ----------
export class RaceGame {
  constructor(random = Math.random) {
    this.distance = 0;
    this.speed = 20;
    this.lane = 0; // -1, 0 or 1
    this.x = 0;
    this.score = 0;
    this.rival = { distance: 0, score: 0, nextPresent: 90, remembers: "share" };
    this.choices = [];
    this.gate = 0;
    this.dizzy = 0;
    this.finished = false;
    this.gates = GATES.map((at) => ({ at, shareLane: random() < 0.5 ? -1 : 1 }));
    this.items = [];
    for (let at = 45; at < LENGTH - 25; at += 15) {
      if (GATES.some((g) => at > g - 48 && at < g + 14)) continue;
      const lanes = [-1, 0, 1].sort(() => random() - 0.5);
      const kind = random();
      if (kind < 0.35) { // a line of presents
        for (const step of [0, 4, 8]) this.items.push({ type: "present", lane: lanes[0], at: at + step });
      } else if (kind < 0.75) {
        this.items.push({ type: "snowman", lane: lanes[0], at }, { type: "present", lane: lanes[1], at });
      } else { // a star squeezed between two snowmen
        this.items.push({ type: "snowman", lane: lanes[0], at }, { type: "snowman", lane: lanes[1], at }, { type: "star", lane: lanes[2], at });
      }
    }
  }
  steer(direction) { this.lane = Math.max(-1, Math.min(1, this.lane + direction)); }
  crash() {
    this.score = Math.max(0, this.score + POINTS.crash);
    this.speed = 9;
    this.dizzy = 0.8;
  }
  step(dt) { // returns a list of events
    const events = [];
    if (this.finished) return events;
    const top = 23 + 8 * this.distance / LENGTH;
    this.speed = Math.min(top, this.speed + 15 * dt);
    this.dizzy = Math.max(0, this.dizzy - dt);
    this.distance += this.speed * dt;
    this.x += (this.lane * LANE - this.x) * Math.min(1, dt * 13);

    for (const item of this.items) {
      if (item.gone || Math.abs(item.at - this.distance) > 1.5 || Math.abs(item.lane * LANE - this.x) > 1.15) continue;
      item.gone = true;
      if (item.type === "snowman") this.crash();
      else this.score += POINTS[item.type];
      events.push({ type: item.type });
    }
    const r = this.rival;
    r.distance += 25.3 * dt;
    if (r.distance > r.nextPresent) { r.score += 2 * POINTS.present; r.nextPresent += 45; }

    const gate = this.gates[this.gate];
    if (gate && !gate.called && gate.at - this.distance < 60) {
      gate.called = true;
      events.push({ type: "gate", shareLeft: gate.shareLane === -1 });
    }
    if (gate && this.distance >= gate.at) {
      this.gate++;
      if (Math.abs(this.x) < LANE / 2) {
        this.crash();
        events.push({ type: "pole" });
      } else {
        const you = Math.sign(this.x) === gate.shareLane ? "share" : "steal";
        const him = r.remembers; // tit for tat: starts nice, then copies your last move
        const [yours, his] = DEALS[`${you}-${him}`];
        this.score += yours;
        r.score += his;
        r.remembers = you;
        this.choices.push(you);
        events.push({ type: "deal", you, him, yours, his });
      }
    }
    if (this.distance >= LENGTH) {
      this.finished = true;
      this.first = r.distance <= this.distance;
      if (this.first) this.score += POINTS.first; else r.score += POINTS.first;
      events.push({ type: "finish" });
    }
    return events;
  }
}

// ---------- Models ----------
const mat = (color, more = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.6, side: THREE.DoubleSide, ...more });
const glow = (color) => new THREE.MeshBasicMaterial({ color });

function makeCar(colour, extras) { // an original little two-seater, seen mostly from behind
  const car = new THREE.Group();
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    car.add(mesh);
    return mesh;
  };
  const side = (points, width, material) => { // side view (front is -z) stretched to a width
    const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 1 });
    geometry.translate(0, 0, -width / 2);
    geometry.rotateY(Math.PI / 2);
    add(geometry, material, 0, 0, 0);
  };
  const paint = mat(colour, { roughness: 0.3, metalness: 0.15 });
  side([[-1.55, 0.3], [-1.6, 0.52], [-1.2, 0.74], [0.6, 0.84], [1.4, 0.82], [1.58, 0.62], [1.52, 0.3]].map(([z, y]) => [-z, y]), 1.5, paint);
  side([[0.55, 0.84], [0.15, 1.28], [-0.55, 1.3], [-1.05, 0.86]], 1.12, mat(0x141826, { roughness: 0.25 }));
  const wheel = new THREE.CylinderGeometry(0.33, 0.33, 0.26, 10).rotateZ(Math.PI / 2);
  for (const x of [-0.78, 0.78]) for (const z of [-1, 1]) add(wheel, mat(0x0c0d12), x, 0.33, z);
  for (const x of [-0.52, 0.52]) {
    add(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 10).rotateX(Math.PI / 2), glow(0xff5a4a), x, 0.62, 1.64);
    add(new THREE.BoxGeometry(0.3, 0.12, 0.06), glow(0xfff6c8), x, 0.55, -1.64);
  }
  add(new THREE.BoxGeometry(0.5, 0.16, 0.05), mat(0xffffff), 0, 0.46, 1.66);
  extras?.(add);
  return car;
}
const redCar = () => makeCar(0xe0142a, (add) => { // Christmas tree tied to the roof
  const cone = (r, h, z) => add(new THREE.ConeGeometry(r, h, 7).rotateX(-Math.PI / 2), mat(0x1fa04a), 0, 1.58, z);
  cone(0.42, 0.9, 0.35); cone(0.34, 0.8, -0.2); cone(0.24, 0.7, -0.7);
  add(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 6).rotateX(Math.PI / 2), mat(0x7a4a24), 0, 1.58, 0.95);
  [[0.3, 1.75, 0.5, 0xffe600], [-0.28, 1.72, 0.2, 0xff2bd6], [0.1, 1.86, -0.1, 0x00e5ff], [-0.1, 1.9, 0.55, 0xff3030]]
    .forEach(([x, y, z, c]) => add(new THREE.IcosahedronGeometry(0.07, 0), glow(c), x, y, z));
});
const greenCar = () => makeCar(0x17a34a, (add) => { // the rival wears antlers and a red nose
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 5), mat(0xc08a50), 0.4 * s, 1.6, 0.1).rotation.z = -0.35 * s;
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 5), mat(0xc08a50), 0.62 * s, 1.72, 0.1).rotation.z = -1.1 * s;
  }
  add(new THREE.IcosahedronGeometry(0.17, 1), glow(0xff2030), 0, 0.62, -1.75);
});
function makeItem(type) {
  const g = new THREE.Group();
  const add = (geometry, material, x, y, z) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); g.add(m); return m; };
  if (type === "present") {
    const [box, ribbon] = [[0xff2bd6, 0xffe600], [0x00b8ff, 0xffffff], [0x39d353, 0xff3048]][Math.floor(Math.random() * 3)];
    add(new THREE.BoxGeometry(0.85, 0.75, 0.85), mat(box), 0, 0.6, 0);
    add(new THREE.BoxGeometry(0.2, 0.79, 0.89), mat(ribbon), 0, 0.6, 0);
    add(new THREE.BoxGeometry(0.89, 0.79, 0.2), mat(ribbon), 0, 0.6, 0);
    for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.15, 0.32, 5), mat(ribbon), 0.15 * s, 1.08, 0).rotation.z = 1.1 * s;
  } else if (type === "star") {
    const points = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 0.3 : 0.7, a = Math.PI / 2 + i * Math.PI / 5;
      return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
    });
    add(new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: 0.18, bevelEnabled: false }), mat(0xffd21f, { emissive: 0xffa800, emissiveIntensity: 0.6 }), 0, 1.05, 0);
  } else {
    const snow = mat(0xf4f8ff), dark = mat(0x11131a);
    add(new THREE.IcosahedronGeometry(0.72, 1), snow, 0, 0.6, 0);
    add(new THREE.IcosahedronGeometry(0.5, 1), snow, 0, 1.45, 0);
    add(new THREE.IcosahedronGeometry(0.35, 1), snow, 0, 2.1, 0);
    add(new THREE.ConeGeometry(0.09, 0.45, 5).rotateX(Math.PI / 2), mat(0xff8a1f), 0, 2.1, 0.48);
    for (const s of [-1, 1]) add(new THREE.IcosahedronGeometry(0.06, 0), dark, 0.13 * s, 2.22, 0.31);
    add(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 8), mat(0xff2038), 0, 1.82, 0);
    add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 8), dark, 0, 2.38, 0);
    add(new THREE.CylinderGeometry(0.26, 0.26, 0.4, 8), dark, 0, 2.6, 0);
  }
  return g;
}
function makeTree() {
  const g = new THREE.Group();
  const h = 0.9 + Math.random() * 0.8;
  [[1.5, 1.8, 1.4], [1.15, 1.6, 2.4], [0.75, 1.4, 3.3]].forEach(([r, height, y], i) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, height, 7), mat([0x17803c, 0x1c9447, 0xdfeaff][i]));
    cone.position.y = y;
    g.add(cone);
  });
  const colours = [0xffe600, 0xff2bd6, 0x00e5ff, 0xff4040];
  for (let i = 0; i < 9; i++) {
    const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), glow(colours[i % 4]));
    const y = 0.9 + i * 0.27, r = 1.35 - i * 0.12;
    bulb.position.set(Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r);
    g.add(bulb);
  }
  g.scale.setScalar(h);
  return g;
}
function sign(text, colour, width) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 128;
  const c = canvas.getContext("2d");
  c.fillStyle = colour; c.fillRect(0, 0, 512, 128);
  c.fillStyle = "#000"; c.fillRect(10, 10, 492, 108);
  c.fillStyle = colour;
  c.font = "64px Arcade, monospace";
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(text, 256, 70, 470);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
}
function post(height, a, b) { // candy cane pole
  const g = new THREE.Group(), n = Math.round(height / 0.4);
  for (let i = 0; i < n; i++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.4, 8), mat(i % 2 ? a : b));
    ring.position.y = 0.2 + i * 0.4;
    g.add(ring);
  }
  return g;
}
function makeGate(shareLane) {
  const g = new THREE.Group();
  for (const x of [-4.4, 0, 4.4]) { const p = post(5.2, 0xffffff, 0xff2038); p.position.x = x; g.add(p); }
  const left = shareLane === -1;
  const a = sign(left ? "SHARE" : "STEAL", left ? "#39ff14" : "#ff3b5c", 4), b = sign(left ? "STEAL" : "SHARE", left ? "#ff3b5c" : "#39ff14", 4);
  a.position.set(-2.2, 4.6, 0); b.position.set(2.2, 4.6, 0);
  g.add(a, b);
  return g;
}
function makeFinish() {
  const g = new THREE.Group();
  for (const x of [-4.6, 4.6]) { const p = post(6, 0xffffff, 0x111111); p.position.x = x; g.add(p); }
  const s = sign("FINISH", "#ffe600", 9.2);
  s.position.y = 5.4;
  g.add(s);
  return g;
}

// ---------- Drawing and controls ----------
export function mountRace({ canvas, onHud, onEvent }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const night = new THREE.Color(0x0b0a2a);
  scene.background = night;
  scene.fog = new THREE.Fog(night, 45, 105);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 140);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x554a99, 2.2));
  const moon = new THREE.DirectionalLight(0xffffff, 2);
  moon.position.set(-4, 8, 6);
  scene.add(moon);

  const game = new RaceGame();
  // The world bends around the player, so a straight track looks like a winding one.
  const place = (object, x, ahead, y = 0) => {
    const d = game.distance, far = Math.max(0, ahead);
    object.position.set(x + Math.sin(d / 95) * 0.0032 * far * far, y + Math.sin(d / 130) * 0.0011 * far * far, -ahead);
    object.visible = ahead > -9 && ahead < 108;
  };
  const probe = new THREE.Object3D(), ROWS = 44;
  const strips = [
    [-70, 70, 0xa9bdf0, -0.06], [-3.9, 3.9, 0x241b4d, 0], [-4.1, -3.85, 0x00e5ff, 0.02], [3.85, 4.1, 0x00e5ff, 0.02],
    [5.2, 7.6, 0x3a2f73, 0]
  ].map(([l, r, colour, y]) => {
    const geometry = new THREE.BufferGeometry(), index = [];
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ROWS * 6), 3));
    for (let i = 0; i < ROWS - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    geometry.setIndex(index);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { l, r, y, geometry };
  });
  const dashes = [];
  for (let i = 0; i < 18; i++) for (const x of [-LANE / 2, LANE / 2]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 2), glow(0xff2bd6));
    scene.add(mesh);
    dashes.push({ mesh, x, at: i * 6 });
  }
  const trees = Array.from({ length: 22 }, (_, i) => {
    const mesh = makeTree();
    scene.add(mesh);
    return { mesh, x: i % 2 ? 10 + Math.random() * 7 : -6.6 - Math.random() * 8, at: i * 5.2 };
  });
  const items = game.items.map((item) => ({ item, mesh: null }));
  const gates = game.gates.map((g) => { const mesh = makeGate(g.shareLane); scene.add(mesh); return { mesh, at: g.at }; });
  const finish = makeFinish();
  const car = redCar(), rival = greenCar();
  scene.add(finish, car, rival);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  let running = false, frame, last = 0;
  function draw(now) {
    const d = game.distance;
    for (const s of strips) {
      const p = s.geometry.attributes.position;
      for (let i = 0; i < ROWS; i++) {
        place(probe, 0, -9 + i * 2.7);
        p.setXYZ(i * 2, probe.position.x + s.l, probe.position.y + s.y, probe.position.z);
        p.setXYZ(i * 2 + 1, probe.position.x + s.r, probe.position.y + s.y, probe.position.z);
      }
      p.needsUpdate = true;
    }
    for (const o of dashes) { while (o.at < d - 8) o.at += 108; place(o.mesh, o.x, o.at - d, 0.03); }
    for (const o of trees) { while (o.at < d - 9) o.at += 114.4; place(o.mesh, o.x, o.at - d); }
    for (const o of items) {
      const ahead = o.item.at - d, near = ahead > -9 && ahead < 108 && !o.item.gone;
      if (near && !o.mesh) { o.mesh = makeItem(o.item.type); scene.add(o.mesh); }
      if (!near && o.mesh) { discard(o.mesh); o.mesh = null; }
      if (!o.mesh) continue;
      const spins = o.item.type !== "snowman";
      place(o.mesh, o.item.lane * LANE, ahead, spins ? 0.12 + Math.sin(now / 250 + o.item.at) * 0.12 : 0);
      if (spins) o.mesh.rotation.y = now / 600 + o.item.at;
    }
    for (const g of gates) place(g.mesh, 0, g.at - d);
    place(finish, 0, LENGTH - d);
    place(rival, 6.4, Math.max(-7, Math.min(60, game.rival.distance - d + 3)));
    rival.rotation.z = Math.sin(now / 130) * 0.02;
    car.position.set(game.x, Math.abs(Math.sin(now / 60)) * 0.03 * (running ? 1 : 0), 0);
    const turn = game.lane * LANE - game.x;
    car.rotation.set(0, -turn * 0.16 + (game.dizzy ? Math.sin(now / 45) * game.dizzy * 0.5 : 0), -turn * 0.05);
    camera.position.set(game.x * 0.55, 4.5, 8.2);
    camera.lookAt(game.x * 0.55, 1.4, -9);
    renderer.render(scene, camera);
  }
  function discard(object) {
    scene.remove(object);
    object.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
  }
  function loop(now) {
    const dt = Math.min((now - (last || now)) / 1000, 0.05);
    last = now;
    if (running) {
      for (const event of game.step(dt)) onEvent(event, game);
      if (game.finished) running = false;
      onHud(game);
    }
    draw(now);
    frame = requestAnimationFrame(loop);
  }

  // Swipe anywhere, or tap the left or right side.
  let from = null, swiped = false;
  const start = (e) => { from = running && !e.target.closest("button") ? e.touches[0].clientX : null; swiped = false; };
  const drag = (e) => {
    if (from === null) return;
    e.preventDefault();
    const dx = e.touches[0].clientX - from;
    if (Math.abs(dx) < 28) return;
    game.steer(Math.sign(dx));
    from = e.touches[0].clientX;
    swiped = true;
  };
  const end = () => { if (from !== null && !swiped) game.steer(from < innerWidth / 2 ? -1 : 1); from = null; };
  const key = (e) => { if (running && e.key === "ArrowLeft") game.steer(-1); if (running && e.key === "ArrowRight") game.steer(1); };
  document.addEventListener("touchstart", start, { passive: true });
  document.addEventListener("touchmove", drag, { passive: false });
  document.addEventListener("touchend", end);
  document.addEventListener("keydown", key);
  addEventListener("resize", resize);
  resize();
  frame = requestAnimationFrame(loop);
  return {
    game,
    start() { running = true; },
    stop() {
      cancelAnimationFrame(frame);
      document.removeEventListener("touchstart", start);
      document.removeEventListener("touchmove", drag);
      document.removeEventListener("touchend", end);
      document.removeEventListener("keydown", key);
      removeEventListener("resize", resize);
      discard(scene);
      renderer.dispose();
    }
  };
}
