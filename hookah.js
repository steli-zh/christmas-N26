// Bonus game: build the hookah from the bottom up, then serve it.
import * as THREE from "./three.min.js?v=5";

const COUNTER = 0, CUSTOMER = 5.2; // x positions the camera moves between
const MOUTH = new THREE.Vector3(CUSTOMER + 0.42, 2.02, 0.62);
const mat = (color, more = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.7, side: THREE.DoubleSide, ...more });
const lathe = (points, material, sides = 12) =>
  new THREE.Mesh(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides), material);
const at = (mesh, x, y, z) => { mesh.position.set(x, y, z); return mesh; };

function hose(points) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, 32, 0.055, 6);
}
const HOSE_RESTING = [[0.12, 1.5, 0.05], [0.55, 1.6, 0.2], [0.95, 1.0, 0.45], [0.8, 0.1, 0.7], [0.2, 0.08, 0.95], [-0.5, 0.08, 0.85]];

function makeParts() {
  const brass = mat(0xe0a83a, { metalness: 0.35, roughness: 0.35 });
  const group = (...meshes) => { const g = new THREE.Group(); g.add(...meshes); return g; };
  const stem = group(
    lathe([[0.05, 0.35], [0.05, 1.12], [0.26, 1.15], [0.26, 1.3], [0.12, 1.36], [0.12, 1.62], [0.2, 1.74], [0.08, 1.88], [0.08, 2.1], [0.16, 2.2], [0.07, 2.32], [0.07, 2.52]], brass),
    lathe([[0.07, 2.4], [0.5, 2.42], [0.54, 2.48], [0.07, 2.45]], brass, 14)
  );
  const pipe = new THREE.Mesh(hose(HOSE_RESTING), mat(0xff2bd6));
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.07, 0.42, 6), brass);
  tip.position.set(-0.68, 0.09, 0.8);
  tip.rotation.z = Math.PI / 2;
  const coalColour = mat(0x3a3f4d, { emissive: 0xff4a10, emissiveIntensity: 0.9 });
  const coals = [[-0.12, 0.02], [0.12, 0.08], [0.02, -0.13]].map(([x, z], i) => {
    const coal = at(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.17), coalColour), x, 3.13, z);
    coal.rotation.y = i;
    return coal;
  });
  const tobacco = at(new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 1), mat(0x9b3b1f)), 0, 2.93, 0);
  tobacco.scale.y = 0.35;
  const parts = {
    base: group(lathe([[0, 0], [0.62, 0], [0.74, 0.18], [0.7, 0.45], [0.42, 0.78], [0.22, 0.98], [0.28, 1.16]],
      mat(0x35d6ff, { transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.2 }))),
    water: group(lathe([[0, 0.04], [0.58, 0.04], [0.69, 0.19], [0.65, 0.44], [0.58, 0.54], [0, 0.54]], mat(0x2468ff, { transparent: true, opacity: 0.75 }))),
    stem,
    hose: group(pipe, tip),
    bowl: group(lathe([[0.08, 2.5], [0.13, 2.62], [0.3, 2.76], [0.34, 2.98], [0.27, 2.98], [0.22, 2.8], [0, 2.78]], mat(0xc4622d))),
    tobacco: group(tobacco),
    foil: group(lathe([[0, 3.05], [0.33, 3.03], [0.38, 2.9]], mat(0xe8eef8, { metalness: 0.4, roughness: 0.3 }), 10)),
    coals: group(...coals)
  };
  return { parts, pipe, tip, coalColour };
}

function makeCustomer() { // a relaxed grown-up with a beard, a beanie and a Christmas jumper
  const person = new THREE.Group();
  const add = (geometry, colour, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const mesh = at(new THREE.Mesh(geometry, mat(colour)), x, y, z);
    mesh.scale.set(sx, sy, sz);
    person.add(mesh);
    return mesh;
  };
  const ball = (r) => new THREE.IcosahedronGeometry(r, 1);
  add(new THREE.CylinderGeometry(1.25, 1.35, 0.35, 10), 0x6a2bd9, 0, 0.17, 0); // cushion
  for (const side of [-1, 1]) {
    add(ball(0.34), 0x27408b, 0.5 * side, 0.55, 0.35, 1.5, 0.8, 0.9); // crossed legs
    add(ball(0.2), 0xffffff, 0.35 * -side, 0.48, 0.82, 1.3, 0.8, 0.9);
  }
  add(ball(0.62), 0xd31f3c, 0, 1.18, 0, 1.05, 1.15, 0.8); // jumper
  add(new THREE.CylinderGeometry(0.66, 0.66, 0.1, 12), 0xffffff, 0, 1.12, 0, 1, 1, 0.8);
  add(new THREE.CylinderGeometry(0.63, 0.63, 0.07, 12), 0x2fd45a, 0, 1.32, 0, 1, 1, 0.8);
  const head = new THREE.Group();
  head.position.set(0, 2.15, 0.05);
  person.add(head);
  const onHead = (...args) => { const mesh = add(...args); head.add(mesh); return mesh; };
  onHead(ball(0.42), 0xe3a878, 0, 0, 0, 0.95, 1.08, 0.95);
  onHead(ball(0.34), 0x4a2a18, 0, -0.27, 0.13, 1.05, 0.85, 0.9); // beard
  onHead(ball(0.08), 0xd99566, 0, 0.0, 0.42); // nose
  onHead(new THREE.BoxGeometry(0.2, 0.05, 0.05), 0xffc9b0, 0, -0.16, 0.42); // mouth
  for (const side of [-1, 1]) onHead(new THREE.BoxGeometry(0.24, 0.13, 0.06), 0x10131c, 0.16 * side, 0.1, 0.39); // sunglasses
  onHead(new THREE.BoxGeometry(0.6, 0.04, 0.05), 0x10131c, 0, 0.14, 0.38);
  onHead(ball(0.44), 0x1fa85a, 0, 0.27, -0.02, 1, 0.72, 1); // beanie
  onHead(new THREE.CylinderGeometry(0.45, 0.45, 0.13, 12), 0xffffff, 0, 0.23, 0);
  onHead(ball(0.12), 0xffffff, 0, 0.64, 0);
  // Arms: one rests, one lifts to hold the hose after serving.
  const arm = (side) => {
    const g = new THREE.Group();
    g.position.set(0.58 * side, 1.5, 0.05);
    const sleeve = at(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.72, 7), mat(0xd31f3c)), 0, -0.32, 0);
    const hand = at(new THREE.Mesh(ball(0.14), mat(0xe3a878)), 0, -0.74, 0);
    g.add(sleeve, hand);
    g.rotation.set(-0.7, 0, 0.12 * side);
    person.add(g);
    return g;
  };
  arm(-1);
  return { person, head, arm: arm(1) };
}

export function mountHookah({ canvas, onArrive, onServed, onPuff }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x553388, 2.3));
  const lamp = new THREE.DirectionalLight(0xffffff, 2.3);
  lamp.position.set(-3, 6, 6);
  scene.add(lamp);
  const grid = new THREE.GridHelper(40, 40, 0xff2bd6, 0x8a1d78);
  grid.position.y = -1.01;
  scene.add(grid);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1, 2.4), mat(0x2a1a5e));
  floor.position.set(COUNTER, -0.52, 0.1);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.09, 2.5), mat(0x00b8d9));
  trim.position.set(COUNTER, -0.05, 0.1);
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 10), mat(0xb5651d));
  table.position.set(CUSTOMER - 1.55, -0.92, 0.7);
  scene.add(floor, trim, table);

  const { person, head, arm } = makeCustomer();
  person.position.set(CUSTOMER + 0.35, -1, 0);
  scene.add(person);
  MOUTH.set(person.position.x - 0.02, -1 + 2.15 - 0.16, 0.56);

  const { parts, pipe, tip, coalColour } = makeParts();
  const hookah = new THREE.Group();
  scene.add(hookah);
  const falling = [], smoke = [], bubbles = [];
  const puffShape = new THREE.IcosahedronGeometry(0.2, 1);

  let view = CUSTOMER, viewGoal = CUSTOMER, clock = 0, arrived = false, serving = -1, smoking = -1, puffs = 0, shake = 0;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function puff() {
    for (let i = 0; i < 7; i++) {
      const cloud = new THREE.Mesh(puffShape, mat(0xe9f1ff, { transparent: true, opacity: 0, depthWrite: false }));
      cloud.position.copy(MOUTH);
      scene.add(cloud);
      smoke.push({ cloud, age: -i * 0.13, x: -0.25 + Math.random() * 0.5, y: 0.5 + Math.random() * 0.4, size: 1 + Math.random() * 1.4 });
    }
  }
  const ease = (t) => t * t * (3 - 2 * t);
  let frame, last = 0;
  function loop(now) {
    const dt = Math.min((now - (last || now)) / 1000, 0.05);
    last = now;
    clock += dt;
    // Opening: meet the customer, then move to the counter.
    if (!arrived && clock > 2.4) {
      viewGoal = COUNTER;
      if (Math.abs(view - COUNTER) < 0.15) { arrived = true; onArrive(); }
    }
    view += (viewGoal - view) * Math.min(1, dt * 3.2);
    const far = Math.max(1, 1.1 / camera.aspect);
    const side = view / CUSTOMER; // 0 at the counter, 1 at the customer
    camera.position.set(view - side * 0.45, 2.3 - side * 0.7, (6.6 + side * 0.2) * far);
    camera.lookAt(view - side * 0.45, 1.5 - side * 1.1, 0);

    for (const f of falling) {
      f.speed += 16 * dt;
      f.part.position.y = Math.max(0, f.part.position.y - f.speed * dt);
      if (f.part.position.y === 0) {
        f.squash += dt;
        f.part.scale.y = 1 - 0.12 * Math.max(0, 1 - f.squash * 6);
      }
    }
    shake = Math.max(0, shake - dt);
    if (serving < 0) hookah.position.x = Math.sin(clock * 60) * shake * 0.25;

    if (serving >= 0 && serving < 1) {
      serving = Math.min(1, serving + dt / 1.9);
      const t = ease(serving);
      hookah.position.set(t * (CUSTOMER - 1.55), Math.sin(t * Math.PI) * 0.7 - t * 0.84, t * 0.7);
      hookah.rotation.z = Math.sin(t * Math.PI * 4) * 0.05;
      if (serving === 1) {
        hookah.rotation.z = 0;
        // Hand the customer the hose.
        const m = hookah.worldToLocal(MOUTH.clone());
        const grip = [m.x - 0.3, m.y - 0.12, m.z + 0.3];
        pipe.geometry.dispose();
        pipe.geometry = hose([[0.12, 1.5, 0.05], [0.45, 1.6, 0.4], [0.75, 0.95, 0.85], [m.x - 0.55, m.y - 0.75, m.z + 0.6], grip]);
        const from = new THREE.Vector3(...grip);
        tip.position.copy(from).lerp(m, 0.5);
        tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), m.clone().sub(from).normalize());
        arm.rotation.set(-2.0, 0, -0.62);
        smoking = 0;
        onServed();
      }
    }
    head.rotation.z = Math.sin(clock * 1.6) * 0.05;
    if (smoking >= 0) {
      const before = smoking % 3;
      smoking += dt;
      const phase = smoking % 3;
      const inhale = phase < 1.4;
      coalColour.emissiveIntensity = inhale ? 1 + phase * 1.6 : 0.9;
      head.rotation.x = inhale ? 0.06 : -0.18;
      if (inhale && Math.random() < dt * 16) {
        const bubble = new THREE.Mesh(puffShape, mat(0xffffff));
        bubble.scale.setScalar(0.25);
        bubble.position.set((Math.random() - 0.5) * 0.7, 0.1, 0.25 + Math.random() * 0.3);
        hookah.add(bubble);
        bubbles.push(bubble);
      }
      if (before < 1.4 && phase >= 1.4) { puff(); onPuff(++puffs); }
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      bubbles[i].position.y += dt * 0.7;
      if (bubbles[i].position.y > 0.52) { hookah.remove(bubbles[i]); bubbles[i].material.dispose(); bubbles.splice(i, 1); }
    }
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i];
      s.age += dt;
      if (s.age < 0) continue;
      s.cloud.position.set(MOUTH.x + s.x * s.age, MOUTH.y + s.y * s.age * 0.8, MOUTH.z + 0.15 + s.age * 0.35);
      s.cloud.scale.setScalar(0.35 + s.age * s.size * 0.5);
      s.cloud.material.opacity = Math.max(0, 0.7 * (1 - s.age / 2.6));
      if (s.age > 2.6) { scene.remove(s.cloud); s.cloud.material.dispose(); smoke.splice(i, 1); }
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(loop);
  }
  addEventListener("resize", resize);
  resize();
  frame = requestAnimationFrame(loop);
  return {
    add(name) {
      const part = parts[name];
      part.position.y = 2.6;
      hookah.add(part);
      falling.push({ part, speed: 0, squash: 0 });
    },
    wrong() { shake = 0.35; },
    serve() { hookah.position.x = 0; serving = 0; viewGoal = CUSTOMER; },
    stop() {
      cancelAnimationFrame(frame);
      removeEventListener("resize", resize);
      puffShape.dispose();
      Object.values(parts).forEach((p) => scene.add(p));
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => m.dispose()); });
      renderer.dispose();
    }
  };
}
