"use strict";
// Level 1: guide the reindeer, collect every light, dodge the lumps of coal.
const MAZE_MAP = [
  "#############",
  "#.....#.....#",
  "#.###.#.###.#",
  "#...........#",
  "#.##.###.##.#",
  "#.#.......#.#",
  "#.#.##.##.#.#",
  "#...#   #...#",
  "#.#.#####.#.#",
  "#.#.......#.#",
  "#.##.###.##.#",
  "#..... .....#",
  "#.###.#.###.#",
  "#.....#.....#",
  "#############"
];
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

// ---------- Rules (no drawing) ----------
class MazeGame {
  constructor() {
    this.lights = new Set();
    MAZE_MAP.forEach((row, y) => [...row].forEach((c, x) => { if (c === ".") this.lights.add(`${x},${y}`); }));
    this.total = this.lights.size;
    this.time = 60;
    this.lives = 3;
    this.status = "playing";
    this.reset();
  }
  reset() {
    this.player = { x: 6, y: 11, dx: 0, dy: 0, t: 0 };
    this.want = null;
    this.coals = [
      { x: 5, y: 7, dx: 0, dy: 0, t: 0, speed: 2.7, wait: 1.5 },
      { x: 7, y: 7, dx: 0, dy: 0, t: 0, speed: 3.1, wait: 7 }
    ];
  }
  open(x, y) { return MAZE_MAP[y][x] !== "#"; }
  steer(name) {
    this.want = DIRS[name];
    const p = this.player, [dx, dy] = this.want;
    if (p.t > 0 && dx === -p.dx && dy === -p.dy) { // turn back at once
      p.x += p.dx; p.y += p.dy; p.dx = dx; p.dy = dy; p.t = 1 - p.t;
    }
  }
  move(e, distance, choose) {
    if (!e.dx && !e.dy) choose(e);
    if (!e.dx && !e.dy) return;
    e.t += distance;
    if (e.t >= 1) {
      const rest = e.t - 1;
      e.x += e.dx; e.y += e.dy; e.t = 0;
      choose(e);
      if (e.dx || e.dy) e.t = rest;
    }
  }
  step(dt) { // returns "light", "hit" or undefined
    if (this.status !== "playing" || !this.want) return;
    this.time -= dt;
    if (this.time <= 0) { this.time = 0; this.status = "lost"; return "hit"; }

    let event;
    this.move(this.player, 5.6 * dt, (p) => {
      if (this.open(p.x + this.want[0], p.y + this.want[1])) [p.dx, p.dy] = this.want;
      else if (!this.open(p.x + p.dx, p.y + p.dy)) p.dx = p.dy = 0;
    });
    const p = this.player;
    const cell = p.t < 0.5 ? `${p.x},${p.y}` : `${p.x + p.dx},${p.y + p.dy}`;
    if (this.lights.delete(cell)) event = "light";
    if (!this.lights.size) { this.status = "won"; return event; }

    for (const c of this.coals) {
      if ((c.wait -= dt) > 0) continue;
      this.move(c, c.speed * dt, (e) => {
        const all = Object.values(DIRS).filter(([dx, dy]) => this.open(e.x + dx, e.y + dy));
        const ahead = all.filter(([dx, dy]) => dx !== -e.dx || dy !== -e.dy || (!e.dx && !e.dy));
        const options = ahead.length ? ahead : all;
        const far = ([dx, dy]) => Math.hypot(e.x + dx - p.x, e.y + dy - p.y);
        // Inside the pen, always head for the exit.
        if (e.y === 7 && e.x > 4 && e.x < 8) [e.dx, e.dy] = e.x === 6 ? DIRS.up : e.x < 6 ? DIRS.right : DIRS.left;
        else if (Math.random() < 0.45) [e.dx, e.dy] = options.reduce((a, b) => (far(b) < far(a) ? b : a));
        else [e.dx, e.dy] = options[Math.floor(Math.random() * options.length)];
        // Never go back into the pen.
        if (e.y === 5 && e.x === 6 && e.dy === 1) [e.dx, e.dy] = Math.random() < 0.5 ? DIRS.left : DIRS.right;
      });
      const gap = Math.hypot(c.x + c.dx * c.t - p.x - p.dx * p.t, c.y + c.dy * c.t - p.y - p.dy * p.t);
      if (gap < 0.6) {
        this.lives--;
        if (this.lives <= 0) this.status = "lost";
        else this.reset();
        return "hit";
      }
    }
    return event;
  }
}

// ---------- Drawing and controls ----------
const REINDEER = [
  "a.a....a.a",
  "aaa....aaa",
  "..a....a..",
  "..bbbbbb..",
  ".bbbbbbbb.",
  ".bwkbbwkb.",
  ".bbbbbbbb.",
  "..bbrrbb..",
  "..bbrrbb..",
  "...bbbb..."
];
const COAL = [
  "...ggg....",
  "..ggggg...",
  ".ggggggg..",
  ".gwwgwwgg.",
  "ggwkgwkggg",
  "gggggggggg",
  "ggpppppggg",
  ".gggggggg.",
  "..gg..gg..",
  "..gg..gg.."
];
const COLOURS = { a: "#d9a066", b: "#b5651d", w: "#fff", k: "#000", r: "#ff2038", g: "#737b94", p: "#ff2bd6" };

function mountMaze({ canvas, hud, onEnd }) {
  const game = new MazeGame();
  const g = canvas.getContext("2d");
  const lightColours = ["#ffe600", "#ff2bd6", "#00e5ff", "#39ff14"];
  let size, frame, last = 0, ended = false;

  function resize() {
    const width = Math.min(canvas.parentElement.clientWidth, (innerHeight - 250) * 13 / 15, 440);
    const scale = Math.min(devicePixelRatio || 1, 3);
    size = Math.max(16, Math.floor(width / 13));
    canvas.style.width = `${size * 13}px`;
    canvas.style.height = `${size * 15}px`;
    canvas.width = size * 13 * scale;
    canvas.height = size * 15 * scale;
    g.setTransform(scale, 0, 0, scale, 0, 0);
  }
  function sprite(art, e) {
    const px = size * 0.96 / 10, x0 = (e.x + e.dx * e.t + 0.02) * size, y0 = (e.y + e.dy * e.t + 0.02) * size;
    art.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === ".") return;
      g.fillStyle = COLOURS[c];
      g.fillRect(x0 + x * px, y0 + y * px, px + 0.4, px + 0.4);
    }));
  }
  function draw(now) {
    g.fillStyle = "#000";
    g.fillRect(0, 0, size * 13, size * 15);
    // Neon outline only where a wall meets a path.
    g.strokeStyle = "#2f6bff";
    g.lineWidth = 2;
    g.beginPath();
    MAZE_MAP.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== "#") return;
      const free = (a, b) => MAZE_MAP[b]?.[a] !== undefined && MAZE_MAP[b][a] !== "#";
      const l = x * size, t = y * size, r = l + size, b = t + size, i = 3;
      if (free(x, y - 1)) { g.moveTo(l, t + i); g.lineTo(r, t + i); }
      if (free(x, y + 1)) { g.moveTo(l, b - i); g.lineTo(r, b - i); }
      if (free(x - 1, y)) { g.moveTo(l + i, t); g.lineTo(l + i, b); }
      if (free(x + 1, y)) { g.moveTo(r - i, t); g.lineTo(r - i, b); }
    }));
    g.stroke();
    for (const key of game.lights) {
      const [x, y] = key.split(",").map(Number);
      const s = size * (0.2 + 0.05 * Math.sin(now / 200 + x + y));
      g.fillStyle = lightColours[(x + y) % 4];
      g.fillRect((x + 0.5) * size - s / 2, (y + 0.5) * size - s / 2, s, s);
    }
    game.coals.forEach((c) => sprite(COAL, c));
    sprite(REINDEER, game.player);
    if (!game.want && !ended) {
      g.fillStyle = "#000";
      g.fillRect(size * 2, size * 8.95, size * 9, size * 1.3);
      g.fillStyle = "#ffe600";
      g.font = `${Math.floor(size * 0.5)}px Arcade, monospace`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("SWIPE TO MOVE", size * 6.5, size * 9.6);
    }
  }
  function loop(now) {
    const dt = Math.min((now - (last || now)) / 1000, 0.05);
    last = now;
    const event = game.step(dt);
    if (event === "light") Sound.eat();
    if (event === "hit") Sound.hit();
    hud.textContent = `TIME ${Math.ceil(game.time)}  LIVES ${game.lives}  LEFT ${game.lights.size}`;
    draw(now);
    if (game.status !== "playing") { ended = true; onEnd(game.status === "won"); return; }
    frame = requestAnimationFrame(loop);
  }

  // Swipe anywhere on the screen, without lifting the finger if you like.
  let from = null;
  const start = (e) => { from = e.target.closest("button") ? null : [e.touches[0].clientX, e.touches[0].clientY]; };
  const drag = (e) => {
    if (!from) return;
    e.preventDefault();
    const dx = e.touches[0].clientX - from[0], dy = e.touches[0].clientY - from[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
    game.steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    from = [e.touches[0].clientX, e.touches[0].clientY];
  };
  const key = (e) => {
    const name = e.key.startsWith("Arrow") && e.key.slice(5).toLowerCase();
    if (DIRS[name]) { e.preventDefault(); game.steer(name); }
  };
  document.addEventListener("touchstart", start, { passive: true });
  document.addEventListener("touchmove", drag, { passive: false });
  document.addEventListener("keydown", key);
  addEventListener("resize", resize);
  resize();
  frame = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("touchstart", start);
    document.removeEventListener("touchmove", drag);
    document.removeEventListener("keydown", key);
    removeEventListener("resize", resize);
  };
}
if (typeof module !== "undefined") module.exports = { MazeGame, MAZE_MAP, DIRS };
