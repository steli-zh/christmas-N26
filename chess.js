"use strict";
// Level 2: one fixed position, mate in one (rook a1 to a8).
const CHESS_START = {
  g1: "wK", a1: "wR", f2: "wP", g2: "wP", h2: "wP",
  g8: "bK", f7: "bP", g7: "bP", h7: "bP"
};
const CHESS_MOVES = { // every legal white move in this position
  a1: ["a2", "a3", "a4", "a5", "a6", "a7", "a8", "b1", "c1", "d1", "e1", "f1"],
  g1: ["f1", "h1"],
  f2: ["f3", "f4"], g2: ["g3", "g4"], h2: ["h3", "h4"]
};
const CHESS_ANSWER = ["a1", "a8"];
const CHESS_ART = {
  K: ["....##....", "..######..", "....##....", ".##.##.##.", "##########", "##########", ".########.", "..######..", "..######..", ".########."],
  R: ["..........", "##.####.##", "##.####.##", "##########", ".########.", "..######..", "..######..", "..######..", ".########.", "##########"],
  P: ["..........", "..........", "...####...", "..######..", "..######..", "...####...", "...####...", "..######..", ".########.", ".########."]
};
const CHESS_NAMES = { K: "king", R: "rook", P: "pawn" };

function chessPiece(code) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "-1 -1 12 12");
  svg.setAttribute("class", code[0] === "w" ? "white-piece" : "black-piece");
  let d = "";
  CHESS_ART[code[1]].forEach((row, y) => [...row].forEach((c, x) => { if (c === "#") d += `M${x} ${y}h1v1h-1z`; }));
  for (const layer of ["edge", "fill"]) { // outline first, piece on top
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", d);
    path.setAttribute("class", layer);
    svg.append(path);
  }
  return svg;
}

function mountChess({ board, message, onMiss, onWin, misses }) {
  let pieces = { ...CHESS_START }, selected = null, locked = false;
  const squares = {};
  for (let rank = 8; rank >= 1; rank--) {
    for (const file of "abcdefgh") {
      const name = file + rank;
      const square = document.createElement("button");
      square.type = "button";
      square.className = "square" + ((file.charCodeAt(0) + rank) % 2 ? " light" : "");
      square.onclick = () => tap(name);
      squares[name] = square;
      board.append(square);
    }
  }
  function draw() {
    for (const [name, square] of Object.entries(squares)) {
      const code = pieces[name];
      square.replaceChildren(...(code ? [chessPiece(code)] : []));
      square.setAttribute("aria-label", code ? `${name}, ${code[0] === "w" ? "white" : "black"} ${CHESS_NAMES[code[1]]}` : name);
      square.classList.toggle("selected", name === selected);
      square.classList.toggle("target", !!selected && CHESS_MOVES[selected].includes(name));
      square.classList.toggle("hint", !locked && misses >= 2 && !selected && name === CHESS_ANSWER[0]);
    }
  }
  function tap(name) {
    if (locked) return;
    if (pieces[name]?.[0] === "w") {
      selected = selected === name ? null : name;
      Sound.tap();
    } else if (selected && CHESS_MOVES[selected].includes(name)) {
      const from = selected;
      pieces[name] = pieces[from];
      delete pieces[from];
      selected = null;
      locked = true;
      if (from === CHESS_ANSWER[0] && name === CHESS_ANSWER[1]) {
        message.textContent = "CHECKMATE!";
        draw();
        squares.g8.classList.add("mated");
        onWin();
        return;
      }
      Sound.wrong();
      misses++;
      onMiss();
      message.textContent = "The king gets away. Try again!";
      setTimeout(() => {
        pieces = { ...CHESS_START };
        locked = false;
        if (misses >= 2) message.textContent = "Hint: the black king is trapped behind his own pawns. Attack along the top row.";
        draw();
      }, 1300);
    } else if (pieces[name]) {
      message.textContent = "You play the white pieces";
    } else if (selected) {
      message.textContent = "That piece can't go there";
    } else {
      message.textContent = "Tap a white piece first";
    }
    draw();
  }
  if (misses >= 2) message.textContent = "Hint: attack along the top row.";
  draw();
}
