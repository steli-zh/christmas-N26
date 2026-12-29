// Bonus level: low-poly 3D budgies. Loaded only when this screen opens.
import * as THREE from "./three.min.js?v=7";

const FLOOR = -2.6;
const flat = (color) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.8, side: THREE.DoubleSide });

function makeBudgie(bodyColour) {
  const bird = new THREE.Group(); // faces +x
  const green = flat(bodyColour), yellow = flat(0xffe32e), dark = flat(0x1b2a1b), beak = flat(0xf0a23c), blue = flat(0x2f6bff);
  const add = (geometry, material, x, y, z, parent = bird) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  add(new THREE.IcosahedronGeometry(0.42, 1), green, 0, 0, 0).scale.set(1.45, 0.95, 0.9);
  add(new THREE.IcosahedronGeometry(0.31, 1), yellow, 0.58, 0.27, 0);
  const nose = add(new THREE.ConeGeometry(0.09, 0.2, 5), beak, 0.9, 0.2, 0);
  nose.rotation.z = -Math.PI / 2 - 0.5;
  add(new THREE.IcosahedronGeometry(0.06, 0), blue, 0.86, 0.32, 0);
  for (const side of [1, -1]) {
    add(new THREE.IcosahedronGeometry(0.055, 0), dark, 0.72, 0.35, 0.24 * side);
    add(new THREE.IcosahedronGeometry(0.05, 0), blue, 0.74, 0.12, 0.23 * side);
  }
  const tail = add(new THREE.ConeGeometry(0.15, 1, 4), blue, -0.98, -0.08, 0);
  tail.rotation.z = Math.PI / 2;
  tail.scale.z = 0.5;

  const wings = [1, -1].map((side) => {
    const wing = new THREE.Group();
    wing.position.set(0.1, 0.15, 0.25 * side);
    const shape = (points, material, y) => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(points.flatMap(([x, z]) => [x, y, z * side]), 3));
      geometry.computeVertexNormals();
      wing.add(new THREE.Mesh(geometry, material));
    };
    shape([[0.32, 0], [-0.42, 0], [0.1, 0.62], [-0.42, 0], [-0.4, 0.75], [0.1, 0.62]], yellow, 0);
    shape([[0.1, 0.62], [-0.4, 0.75], [-0.35, 1.2]], dark, 0);
    for (const x of [0.12, -0.08, -0.28]) shape([[x, 0.08], [x - 0.07, 0.08], [x - 0.05, 0.5]], dark, 0.012);
    bird.add(wing);
    return wing;
  });
  return { bird, wings };
}

export function mountBudgies({ canvas, onEat }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 50);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x553388, 2.4));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(3, 6, 5);
  scene.add(sun);
  const grid = new THREE.GridHelper(24, 24, 0xff2bd6, 0x8a1d78);
  grid.position.y = FLOOR;
  scene.add(grid);

  const flock = [0x35d43a, 0x7be028, 0x1fbf5b, 0x4fe03f].map((colour, i) => {
    const { bird, wings } = makeBudgie(colour);
    bird.scale.setScalar(0.72);
    bird.position.set(Math.cos(i * 1.6) * 1.5, i * 0.7 - 0.6, Math.sin(i * 1.6));
    scene.add(bird);
    return { bird, wings, phase: i * 1.6, seed: null, velocity: new THREE.Vector3(0.1, 0, 0) };
  });
  const seeds = [], seedShape = new THREE.IcosahedronGeometry(0.15, 0), seedColour = flat(0xffb52e);
  const raycaster = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let halfWidth = 2;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0.4, 8);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    halfWidth = Math.min(3.5, Math.tan(Math.PI / 180 * 25) * 8 * camera.aspect - 0.5);
  }
  function drop(event) {
    if (seeds.length >= 4) return;
    const box = canvas.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(
      (event.clientX - box.left) / box.width * 2 - 1,
      1 - (event.clientY - box.top) / box.height * 2), camera);
    const point = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
    if (!point) return;
    const mesh = new THREE.Mesh(seedShape, seedColour);
    mesh.position.set(THREE.MathUtils.clamp(point.x, -halfWidth, halfWidth), Math.max(point.y, FLOOR + 0.2), 0);
    scene.add(mesh);
    const seed = { mesh, speed: 0 };
    seeds.push(seed);
    flock.filter((b) => !b.seed)
      .sort((a, b) => a.bird.position.distanceTo(mesh.position) - b.bird.position.distanceTo(mesh.position))[0].seed = seed;
  }
  canvas.addEventListener("pointerdown", drop);

  const goal = new THREE.Vector3(), step = new THREE.Vector3();
  let frame, last = 0;
  function loop(now) {
    const dt = Math.min((now - (last || now)) / 1000, 0.05), t = now / 1000;
    last = now;
    for (const s of seeds) {
      s.speed += 2.2 * dt;
      s.mesh.position.y = Math.max(FLOOR + 0.15, s.mesh.position.y - s.speed * dt);
      s.mesh.rotation.y += dt * 3;
    }
    for (const b of flock) {
      const p = b.bird.position;
      if (b.seed) goal.copy(b.seed.mesh.position);
      else {
        const a = t * 0.75 + b.phase;
        goal.set(Math.cos(a) * halfWidth * 0.9, Math.sin(a * 1.7 + b.phase) * 0.8 + 0.7, Math.sin(a) * 1.5 - 0.3);
      }
      step.subVectors(goal, p);
      const distance = step.length();
      step.setLength(Math.min(distance * 2.5, b.seed ? 5 : 2.4));
      if (b.seed) step.setLength(Math.max(step.length(), 2));
      b.velocity.lerp(step, Math.min(1, dt * 5));
      p.addScaledVector(b.velocity, dt);
      p.y = Math.max(p.y, FLOOR + 0.3);
      const flatSpeed = Math.hypot(b.velocity.x, b.velocity.z);
      if (flatSpeed > 0.15) {
        const target = Math.atan2(-b.velocity.z, b.velocity.x);
        const turn = Math.atan2(Math.sin(target - b.bird.rotation.y), Math.cos(target - b.bird.rotation.y));
        b.bird.rotation.y += turn * Math.min(1, dt * 6);
      }
      b.bird.rotation.z = THREE.MathUtils.clamp(b.velocity.y * 0.2, -0.6, 0.6);
      const flap = Math.sin(t * (b.seed ? 26 : 17) + b.phase) * 0.75 + 0.15;
      b.wings[0].rotation.x = -flap;
      b.wings[1].rotation.x = flap;
      if (b.seed && p.distanceTo(b.seed.mesh.position) < 0.45) {
        scene.remove(b.seed.mesh);
        seeds.splice(seeds.indexOf(b.seed), 1);
        b.seed = null;
        onEat();
      }
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(loop);
  }
  addEventListener("resize", resize);
  resize();
  frame = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener("resize", resize);
    scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => m.dispose()); });
    renderer.dispose();
  };
}
