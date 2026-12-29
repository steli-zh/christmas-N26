"use strict";

const SAVE_KEY = "christmas-arcade-2026";
const STEPS = ["coin", "name", "start", "maze", "song1", "chess", "song2", "quiz", "hookah", "lastquiz", "budgies", "race", "liked", "feedback", "code", "tickets"];
// These always show SKIP, so nobody gets stuck before the present.
const CAN_SKIP = ["maze", "chess", "quiz", "hookah", "lastquiz", "budgies", "race"];
const QUIZ_BREAK = CONFIG.hookahAfterQuestion;
const screen = document.getElementById("screen");
const testMode = new URLSearchParams(location.search).has("test"); // open the site with ?test at the end
let cleanup = null;
let state = load();

// ---------- Saved progress ----------
function load() {
  const fresh = { step: "coin", name: "", quizIndex: 0, losses: 0, misses: 0, code: "", done: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (saved && STEPS.includes(saved.step)) {
      const merged = { ...fresh, ...saved };
      fixQuizIndex(merged);
      // Saved by name, so adding a level later does not shift it.
      if (STEPS.includes(saved.reached)) merged.done = STEPS.indexOf(saved.reached);
      merged.done = Math.max(merged.done, STEPS.indexOf(merged.step));
      return merged;
    }
  } catch { /* storage unavailable: play without saving */ }
  return fresh;
}
// "quiz" holds the questions before the hookah game, "lastquiz" the ones after it.
function fixQuizIndex(s) {
  if (s.step === "quiz" && !(s.quizIndex < QUIZ_BREAK)) s.quizIndex = 0;
  if (s.step === "lastquiz" && !(s.quizIndex >= QUIZ_BREAK && s.quizIndex < CONFIG.quiz.length)) s.quizIndex = QUIZ_BREAK;
}
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, reached: STEPS[state.done] })); } catch { /* ignore */ }
}
function go(step, changes = {}) {
  // "done" is the furthest step reached, so going back never loses progress.
  state = { ...state, done: Math.max(state.done, STEPS.indexOf(step)), ...changes, step };
  fixQuizIndex(state);
  save();
  render();
}

// ---------- Back and next ----------
const isQuiz = () => state.step === "quiz" || state.step === "lastquiz";
function goBack() {
  const first = state.step === "lastquiz" ? QUIZ_BREAK : 0;
  if (isQuiz() && state.quizIndex > first) return go(state.step, { quizIndex: state.quizIndex - 1 });
  if (state.step === "hookah") return go("quiz", { quizIndex: QUIZ_BREAK - 1 });
  if (state.step === "budgies") return go("lastquiz", { quizIndex: CONFIG.quiz.length - 1 });
  if (state.step === "code") return go("liked"); // feedback is only for a "no"
  go(STEPS[STEPS.indexOf(state.step) - 1]);
}
function goNext() {
  const end = state.step === "quiz" ? QUIZ_BREAK : CONFIG.quiz.length;
  if (isQuiz() && state.quizIndex < end - 1) return go(state.step, { quizIndex: state.quizIndex + 1 });
  if (state.step === "song2") return go("quiz", { quizIndex: 0 });
  if (state.step === "hookah") return go("lastquiz", { quizIndex: QUIZ_BREAK });
  if (state.step === "liked") return go("code");
  go(STEPS[STEPS.indexOf(state.step) + 1]);
}

// ---------- Small helpers ----------
function el(tag, text = "", props = {}) {
  const node = document.createElement(tag);
  node.textContent = text;
  return Object.assign(node, props);
}
function button(text, onclick, className = "") {
  return el("button", text, { type: "button", onclick, className });
}
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function reward(number, next) {
  return [
    el("h1", "YOU WIN!"),
    el("p", `You unlocked song ${number}`),
    el("a", "PLAY SONG", { className: "button", href: CONFIG.songs[number - 1], target: "_blank", rel: "noopener" }),
    button("NEXT LEVEL", () => { Sound.coin(); go(next); }, "primary")
  ];
}

// Pixel icons for the hookah parts
const PART_ART = {
  base: ["#79e4ff", "...##...", "...##...", "..####..", ".##..##.", "##....##", "##....##", "########", ".######."],
  water: ["#4d8dff", "...##...", "...##...", "..####..", ".######.", ".######.", "##.#####", ".#.####.", "..####.."],
  stem: ["#f0bb4a", "...##...", "...##...", ".######.", "...##...", "..####..", "...##...", "..####..", "...##..."],
  hose: ["#ff5fe0", ".####...", "##..##..", "##..##..", "....##..", "...##...", "..##....", "..##..##", "...####."],
  bowl: ["#e07a42", "........", "##....##", "##....##", ".######.", ".######.", "..####..", "...##...", "..####.."],
  tobacco: ["#7ddc4a", "....###.", "..#####.", ".##.###.", ".#.####.", "##.###..", "#.###...", ".#......", "#......."],
  foil: ["#e8eef8", "#.####.#", ".######.", "##.##.##", "########", "####.###", "##.#####", ".######.", "#.####.#"],
  coals: ["#ff7a35", "...#....", "..##..#.", "..###.#.", ".#.####.", "########", "##.##.##", "########", ".######."]
};
function partIcon(id) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg"), path = document.createElementNS(ns, "path");
  const [colour, ...rows] = PART_ART[id];
  svg.setAttribute("viewBox", "0 0 8 8");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("fill", colour);
  path.setAttribute("d", rows.map((row, y) => [...row].map((c, x) => (c === "#" ? `M${x} ${y}h1v1h-1z` : "")).join("")).join(""));
  svg.append(path);
  return svg;
}

// ---------- Screens ----------
// Each returns its elements. Anything that needs the page to exist first goes in afterRender.
let afterRender = null;

const screens = {
  coin: () => [
    el("p", "CHRISTMAS ARCADE", { className: "cyan" }),
    el("div", "", { className: "coin" }),
    button("INSERT COIN", () => { Sound.coin(); go("name"); }, "primary blink"),
    el("p", "1 PLAYER   1 GIFT", { className: "small" })
  ],
  name() {
    const form = el("form");
    const input = el("input", "", { value: state.name, maxLength: 14, required: true, autocomplete: "given-name", placeholder: "YOUR NAME" });
    input.setAttribute("aria-label", "Your name");
    form.append(input, el("button", "OK", { className: "primary" }));
    form.onsubmit = (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (name) { Sound.coin(); go("start", { name }); }
    };
    return [el("h1", "ENTER PLAYER NAME"), form];
  },
  start: () => [
    el("h1", `${CONFIG.welcomeTitle}, ${state.name.toUpperCase()}`),
    button("TAP TO START", () => { Sound.win(); go("maze"); }, "primary blink")
  ],
  maze() {
    const hud = el("p", "", { className: "hud" });
    const canvas = el("canvas", "", { className: "maze" });
    canvas.setAttribute("aria-label", "Maze game");
    const controls = el("div", "", { className: "controls" });
    controls.append(el("p", "Collect every light. Dodge the coal!", { className: "small" }));
    afterRender = () => mountMaze({
      canvas, hud,
      onEnd(won) {
        if (won) {
          Sound.win();
          controls.replaceChildren(el("p", "LEVEL CLEAR!", { className: "message" }), button("GET YOUR PRIZE", () => go("song1"), "primary"));
          return;
        }
        state.losses++;
        save();
        controls.replaceChildren(el("p", "GAME OVER", { className: "message" }), button("TRY AGAIN", render, "primary"));
        if (state.losses >= 3) controls.append(button("SKIP LEVEL", () => go("song1")));
      }
    });
    return [el("h1", "LEVEL 1"), hud, canvas, controls];
  },
  song1: () => reward(1, "chess"),
  chess() {
    const board = el("div", "", { className: "board" });
    const message = el("p", "Tap a piece, then a square", { className: "message tall" });
    const controls = el("div", "", { className: "controls" });
    mountChess({
      board, message, misses: state.misses,
      onMiss() { state.misses++; save(); },
      onWin() { Sound.win(); controls.append(button("GET YOUR PRIZE", () => go("song2"), "primary")); }
    });
    return [el("h1", "LEVEL 2"), el("p", "You are white. Checkmate in ONE move.", { className: "small" }), board, message, controls];
  },
  song2: () => reward(2, "quiz"),
  quiz() {
    const q = CONFIG.quiz[state.quizIndex];
    const message = el("p", "", { className: "message" });
    const options = shuffle(q.options).map((option) => button(option, (e) => {
      if (option !== q.correct) {
        Sound.wrong();
        e.currentTarget.disabled = true;
        message.textContent = "Not quite. Try again!";
        return;
      }
      Sound.win();
      goNext();
    }, "option"));
    return [el("p", `QUESTION ${state.quizIndex + 1} / ${CONFIG.quiz.length}`, { className: "cyan" }), el("h1", q.question), ...options, message];
  },
  lastquiz() { return screens.quiz(); },
  hookah() {
    const canvas = el("canvas", "", { className: "hookah" });
    canvas.setAttribute("aria-label", "Hookah lounge");
    const text = el("p", "Loading...", { className: "message clue" });
    const controls = el("div", "", { className: "controls" });
    const parts = CONFIG.hookahParts;
    const done = () => controls.replaceChildren(button("CONTINUE", () => goNext(), "primary"));
    let placed = 0, misses = 0, gone = false, game = null;

    const clue = () => { text.textContent = `${placed + 1}/${parts.length} ${parts[placed].clue}`; };
    const buttons = shuffle(parts).map(({ id }) => {
      const b = button("", () => {
        if (id !== parts[placed].id) {
          Sound.wrong();
          misses++;
          game.wrong();
          text.textContent = "Not yet! " + parts[placed].clue;
          if (misses >= 2) buttons.find((x) => x.dataset.part === parts[placed].id).classList.add("hint");
          return;
        }
        Sound.place();
        game.add(id);
        b.disabled = true;
        b.classList.remove("hint");
        misses = 0;
        placed++;
        if (placed < parts.length) return clue();
        Sound.win();
        text.textContent = "Perfect! Bring it out.";
        const serve = button("SERVE IT!", () => {
          serve.disabled = true;
          Sound.coin();
          text.textContent = "Coming through...";
          game.serve();
        }, "primary");
        controls.replaceChildren(serve);
      }, "part");
      b.dataset.part = id;
      b.append(partIcon(id), el("span", id.toUpperCase()));
      return b;
    });
    afterRender = () => {
      import("./hookah.js?v=7").then(({ mountHookah }) => {
        if (gone) return;
        game = mountHookah({
          canvas,
          onArrive() {
            const tray = el("div", "", { className: "tray" });
            tray.append(...buttons);
            controls.replaceChildren(tray);
            clue();
          },
          onServed() { text.textContent = "Mmm..."; Sound.bubble(); },
          onPuff(count) {
            if (count === 1) { Sound.win(); text.textContent = `"${CONFIG.hookahThanks}"`; done(); }
          }
        });
        text.textContent = `"${CONFIG.hookahOrder}"`;
      }).catch((error) => {
        console.error(error);
        text.textContent = "The lounge is closed for Christmas!";
        done();
      });
      return () => { gone = true; game?.stop(); };
    };
    return [el("h1", "MAKE THE HOOKAH"), canvas, text, controls];
  },
  budgies() {
    const canvas = el("canvas", "", { className: "budgies" });
    canvas.setAttribute("aria-label", "Budgies flying around. Tap to drop seeds.");
    const count = el("p", "Loading budgies...", { className: "message" });
    const controls = el("div", "", { className: "controls" });
    const next = () => controls.replaceChildren(button("CONTINUE", () => goNext(), "primary"));
    let eaten = 0, gone = false;
    afterRender = () => {
      let stop = null;
      import("./budgies.js?v=7").then(({ mountBudgies }) => {
        if (gone) return;
        stop = mountBudgies({
          canvas,
          onEat() {
            eaten++;
            Sound.chirp();
            count.textContent = eaten < 5 ? `SEEDS EATEN ${eaten} / 5` : "HAPPY BUDGIES!";
            if (eaten === 5) { Sound.win(); next(); }
          }
        });
        count.textContent = "SEEDS EATEN 0 / 5";
      }).catch((error) => {
        console.error(error);
        count.textContent = "The budgies flew off to celebrate!";
        next();
      });
      return () => { gone = true; stop?.(); };
    };
    return [el("h1", "FEED THE BUDGIES"), el("p", "Tap the sky to drop seeds", { className: "small" }), canvas, count, controls];
  },
  race() {
    const rival = CONFIG.raceRival;
    const canvas = el("canvas", "", { className: "race" });
    canvas.setAttribute("aria-label", "Christmas race");
    const hud = el("p", "", { className: "hud" });
    const text = el("p", "Warming up the engine...", { className: "message clue" });
    const controls = el("div", "", { className: "controls" });
    const next = (label = "CONTINUE") => button(label, () => goNext(), "primary");
    let gone = false, race = null;

    const rules = () => {
      const table = el("div", "", { className: "deal" });
      [["BOTH SHARE", "120 each"], [`ONLY YOU STEAL`, "200 for you"], [`ONLY ${rival} STEALS`, `200 for ${rival}`], ["BOTH STEAL", "20 each"]]
        .forEach(([a, b]) => table.append(el("span", a), el("b", b)));
      return table;
    };
    const verdict = (game) => {
      const c = game.choices, steals = c.filter((x) => x === "steal").length;
      if (!c.length) return "You hit every pole. Bold strategy!";
      if (!steals) return `You always shared, so ${rival} did too. Game theory calls that cooperation.`;
      if (steals === 1 && c.at(-1) === "steal") return "Shared, then stole at the very end? Sneaky. Game theory saw that coming!";
      return `${rival} just copied your last move each time. Game theory calls that "tit for tat".`;
    };
    const lines = {
      present: "+5 Present!", star: "+20 Star!", snowman: "Ouch! Snowman. -20",
      pole: "Ouch! Pole. No deal. -20",
      gate: ({ shareLeft }) => (shareLeft ? "< SHARE   or   STEAL >" : "< STEAL   or   SHARE >"),
      deal: ({ you, him, yours }) => (you === him
        ? (you === "share" ? "You both shared! +120 each" : "You both stole! Only +20")
        : you === "steal" ? `You stole it all! +${yours}` : `${rival} stole it all! +0`)
    };
    afterRender = () => {
      import("./race.js?v=7").then(async ({ mountRace }) => {
        await document.fonts?.load("20px Arcade").catch(() => {});
        if (gone) return;
        race = mountRace({
          canvas,
          onHud(game) {
            const first = game.distance >= game.rival.distance;
            hud.textContent = `YOU ${game.score}  ${rival} ${game.rival.score}  ${first ? "1ST" : "2ND"}`;
          },
          onEvent(event, game) {
            if (event.type === "finish") {
              const won = game.score >= game.rival.score;
              if (won) Sound.win(); else Sound.wrong();
              text.textContent = `${won ? "YOU WIN" : `${rival} WINS`} ${game.score} : ${game.rival.score}`;
              const buttons = el("div", "", { className: "pair" });
              buttons.append(button("RACE AGAIN", render), next());
              controls.replaceChildren(el("p", verdict(game), { className: "small" }), buttons);
              return;
            }
            if (event.type === "deal") { if (event.yours >= 100) Sound.coin(); else Sound.wrong(); }
            else if (event.type === "gate") Sound.bubble();
            else if (event.type === "present") Sound.eat();
            else if (event.type === "star") Sound.coin();
            else Sound.hit();
            const line = lines[event.type];
            text.textContent = typeof line === "function" ? line(event) : line;
          }
        });
        hud.textContent = `YOU vs ${rival}`;
        text.textContent = `Swipe to steer. At each gate, share or steal the bonus. ${rival} chooses too!`;
        controls.replaceChildren(rules(), button("START RACE", () => {
          Sound.coin();
          controls.replaceChildren(el("p", "Grab presents and stars. Dodge snowmen and poles!", { className: "small" }));
          text.textContent = "GO!";
          race.start();
        }, "primary"));
      }).catch((error) => {
        console.error(error);
        text.textContent = "The road is snowed in!";
        controls.replaceChildren(next());
      });
      return () => { gone = true; race?.stop(); };
    };
    return [el("h1", "CHRISTMAS RACE"), hud, canvas, text, controls];
  },
  liked: () => [
    el("h1", CONFIG.likedQuestion),
    button("YES", () => { Sound.win(); go("code"); }, "primary"),
    button("NO", () => { Sound.wrong(); go("feedback"); })
  ],
  feedback() {
    const box = el("textarea", "", { maxLength: 1000 });
    box.setAttribute("aria-label", CONFIG.feedbackPrompt);
    const message = el("p", "", { className: "message" });
    const share = async (text) => {
      if (!navigator.share) throw new Error("No share menu");
      await navigator.share({ text: `Feedback for next Christmas: ${text}` });
    };
    const send = button("SEND", async () => {
      const text = box.value.trim();
      if (!text) { message.textContent = "Write something first, or skip"; return; }
      send.disabled = true;
      message.textContent = "Sending...";
      try {
        if (CONFIG.feedbackUrl) {
          const reply = await fetch(CONFIG.feedbackUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ name: state.name, feedback: text })
          });
          if (!reply.ok) throw new Error(`Feedback failed: ${reply.status}`);
        } else await share(text);
        if (state.step === "feedback") go("code");
      } catch (error) {
        console.error(error);
        send.disabled = false;
        message.textContent = "Not sent. Try again, or skip.";
      }
    }, "primary");
    return [el("h1", CONFIG.feedbackPrompt), box, send, button("SKIP", () => go("code")), message];
  },
  code() {
    const form = el("form");
    const input = el("input", "", { inputMode: "numeric", maxLength: 8, autocomplete: "off", placeholder: "--------", className: "code" });
    input.setAttribute("aria-label", "Secret code");
    const submit = el("button", "UNLOCK", { className: "primary" });
    const message = el("p", "", { className: "message" });
    form.append(input, submit, message);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const code = input.value.trim();
      if (!/^\d{8}$/.test(code)) { message.textContent = "The code has 8 digits"; return; }
      if (!CONFIG.lockedGift) {
        if (testMode) go("tickets");
        else message.textContent = "The gift is not loaded yet. Come back soon!";
        return;
      }
      submit.disabled = true;
      message.textContent = "Checking...";
      try {
        await Lock.unlock(CONFIG.lockedGift, code);
        if (state.step === "code") go("tickets", { code });
      } catch {
        Sound.wrong();
        submit.disabled = false;
        message.textContent = "Wrong code. Try again!";
      }
    };
    return [el("h1", "ENTER SECRET CODE"), el("p", `Clue: ${CONFIG.codeClue}`, { className: "small" }), form];
  },
  tickets() {
    const box = el("div", "Opening...", { className: "gift" });
    // The code is kept, not the gift, so a ticket link added later still shows up.
    afterRender = () => {
      if (!CONFIG.lockedGift && !testMode) { go("code"); return null; }
      const opened = CONFIG.lockedGift
        ? Lock.unlock(CONFIG.lockedGift, state.code)
        : Promise.resolve({ message: "TEST: your personal message", event: "TEST: event and date", link: "" });
      let stop = null, gone = false;
      opened.then((gift) => {
        if (gone) return;
        const parts = [el("p", gift.message, { className: "gift-text" })];
        if (gift.event) parts.push(el("p", gift.event, { className: "message" }));
        if (/^https:\/\//.test(gift.link)) parts.push(el("a", "OPEN TICKETS", { className: "button primary", href: gift.link, target: "_blank", rel: "noopener" }));
        else parts.push(el("p", "Your tickets will appear here soon", { className: "small" }));
        box.replaceChildren(...parts);
        Sound.win();
        stop = confetti();
      }).catch(() => { if (!gone) go("code", { code: "", done: STEPS.indexOf("code") }); });
      return () => { gone = true; stop?.(); };
    };
    return [el("h1", "GIFT UNLOCKED!"), box, button("PLAY AGAIN", () => { Sound.coin(); go("coin", { quizIndex: 0, losses: 0, misses: 0 }); })];
  }
};

function render() {
  cleanup?.();
  cleanup = afterRender = null;
  screen.className = `screen-${state.step}`;
  // Quiet on the song screens, so the YouTube songs get their moment.
  Sound.music(state.step.startsWith("song") ? null : ["maze", "race"].includes(state.step) ? "fast" : "calm");
  screen.replaceChildren(...screens[state.step]());
  const index = STEPS.indexOf(state.step);
  document.getElementById("back").hidden = index === 0;
  const passed = index < state.done;
  const next = document.getElementById("next");
  next.hidden = !passed && !CAN_SKIP.includes(state.step);
  next.textContent = passed ? "NEXT >" : "SKIP >";
  const setup = afterRender;
  const shown = state;
  const stop = setup?.() || null;
  if (state !== shown) return; // the screen moved on by itself
  cleanup = stop;
  document.getElementById("test-label").textContent = `${STEPS.indexOf(state.step) + 1}/${STEPS.length} ${state.step}`;
  window.scrollTo(0, 0);
}

// ---------- Snow and confetti ----------
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

function particles(canvas, count, make, fall) {
  const g = canvas.getContext("2d");
  let frame, last = 0;
  const resize = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  addEventListener("resize", resize);
  resize();
  const items = Array.from({ length: count }, make);
  const loop = (now) => {
    const dt = Math.min((now - (last || now)) / 1000, 0.05);
    last = now;
    g.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of items) {
      fall(p, dt, now);
      g.fillStyle = p.colour;
      g.fillRect(Math.round(p.x * canvas.width), Math.round(p.y * canvas.height), p.size, p.size);
    }
    if (!calm) frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(frame); removeEventListener("resize", resize); g.clearRect(0, 0, canvas.width, canvas.height); };
}
particles(document.getElementById("snow"), 45,
  () => ({ x: Math.random(), y: Math.random(), size: 2 + Math.floor(Math.random() * 3), speed: 0.03 + Math.random() * 0.06, colour: "#8fa3c7" }),
  (p, dt, now) => {
    p.y += p.speed * dt;
    p.x += Math.sin(now / 1500 + p.speed * 200) * 0.0004;
    if (p.y > 1) { p.y = -0.02; p.x = Math.random(); }
  });
function confetti() {
  if (calm) return null;
  const colours = ["#ffe600", "#ff2bd6", "#00e5ff", "#39ff14", "#ff2038"];
  return particles(document.getElementById("confetti"), 110,
    () => ({ x: Math.random(), y: -Math.random() * 1.2, size: 6 + Math.floor(Math.random() * 5), speed: 0.25 + Math.random() * 0.3, colour: colours[Math.floor(Math.random() * 5)] }),
    (p, dt, now) => { p.y += p.speed * dt; p.x += Math.sin(now / 300 + p.speed * 90) * 0.0015; });
}

document.getElementById("back").onclick = () => { Sound.tap(); goBack(); };
document.getElementById("next").onclick = () => { Sound.tap(); goNext(); };

// ---------- Sound button ----------
const mute = document.getElementById("mute");
const showMute = () => { mute.textContent = Sound.muted ? "SOUND OFF" : "SOUND ON"; };
mute.onclick = () => { Sound.toggle(); showMute(); };
showMute();

// ---------- Test bar ----------
if (testMode) {
  document.getElementById("test-bar").hidden = false;
  document.getElementById("test-back").onclick = () => go(STEPS[Math.max(0, STEPS.indexOf(state.step) - 1)], { quizIndex: 0 });
  document.getElementById("test-next").onclick = () => go(STEPS[Math.min(STEPS.length - 1, STEPS.indexOf(state.step) + 1)], { quizIndex: 0 });
  document.getElementById("test-reset").onclick = () => go("coin", { name: "", quizIndex: 0, losses: 0, misses: 0, code: "", done: 0 });
}

render();
