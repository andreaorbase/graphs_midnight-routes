// Canvas drawing, player controls, race flow, stats card, and replay.
// The player drives from A to B by clicking stops. When they reach B,
// the rival panel (rival.js) unlocks.

const canvas = document.getElementById("map");
const ctx = canvas.getContext("2d");
const stepsText = document.getElementById("steps");
const costText = document.getElementById("cost");
const statusText = document.getElementById("status");

let map;
let player; // { path: [stop ids], cost, finished }

const DRIVE_TIME = 1000; // ms to drive from one stop to the next

let drive = null;   // jeepney moving right now: { from, to, road, start, ghostShown }
let ghosts = [];    // ghost pop-ups on haunted roads: { x, y, danger, start }
let heading = -Math.PI / 2; // direction the jeepney faces (starts facing up)
let animFrame = null;

const jeepImage = new Image();
jeepImage.src = "assets/jeep.png";

// ---------- Setup ----------

function newMap() {
  map = generateMap();
  map.decor = generateDecor(map.graph, canvas.width, canvas.height);
  shuffleJeepneyIcons();
  restartRoute();
}

function restartRoute() {
  cancelDrive();
  heading = -Math.PI / 2;
  player = { path: [map.start], cost: 0, finished: false };
  resetRival();
  update();
}

function currentStop() {
  return player.path[player.path.length - 1];
}

// ---------- Player moves ----------

// Start driving to a stop. The move counts once the jeepney arrives.
function moveTo(stop) {
  const from = currentStop();
  const road = map.graph.neighbors(from).get(stop);
  if (!road || player.finished || drive) return; // only neighbors, one move at a time

  playSfx("choose_stop");
  startEngine();
  drive = { from, to: stop, road, start: performance.now(), ghostShown: false };
  const p = map.graph.stops.get(from);
  const q = map.graph.stops.get(stop);
  heading = Math.atan2(q.y - p.y, q.x - p.x);
  drawMap(); // hide the yellow rings while driving
  runAnimation();
}

// Arrived: add the stop and its cost
function finishDrive() {
  stopEngine();
  player.path.push(drive.to);
  player.cost += drive.road.cost;
  if (drive.to === map.goal) player.finished = true;
  drive = null;
  update();
}

function cancelDrive() {
  if (drive) stopEngine();
  drive = null;
  ghosts = [];
}

// Animation loop: runs only while the jeepney or a ghost is moving
function runAnimation() {
  if (animFrame) return;
  const tick = now => {
    if (drive) {
      const t = (now - drive.start) / DRIVE_TIME;
      // Ghost pops up halfway along a haunted road
      if (t >= 0.5 && !drive.ghostShown && drive.road.danger > 0) {
        const p = map.graph.stops.get(drive.from);
        const q = map.graph.stops.get(drive.to);
        ghosts.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, danger: drive.road.danger, start: now });
        drive.ghostShown = true;
      }
      if (t >= 1) finishDrive();
    }
    ghosts = ghosts.filter(g => now - g.start < 1400);

    drawMap(now);
    if (drive || ghosts.length > 0) animFrame = requestAnimationFrame(tick);
    else animFrame = null;
  };
  animFrame = requestAnimationFrame(tick);
}

function undo() {
  if (player.path.length <= 1 || player.finished || drive) return;
  const last = player.path.pop();
  player.cost -= map.graph.neighbors(currentStop()).get(last).cost;
  player.finished = false;
  update();
}

// Which stop (if any) is at this mouse position?
function stopAt(event) {
  const rect = canvas.getBoundingClientRect();
  // clientLeft/clientTop skip the border, clientWidth/clientHeight are the inside size
  const x = (event.clientX - rect.left - canvas.clientLeft) * (canvas.width / canvas.clientWidth);
  const y = (event.clientY - rect.top - canvas.clientTop) * (canvas.height / canvas.clientHeight);
  for (const [id, s] of map.graph.stops) {
    if (Math.hypot(s.x - x, s.y - y) <= 16) return id;
  }
  return null;
}

function isClickable(stop) {
  return stop !== null && !player.finished && !drive && map.graph.neighbors(currentStop()).has(stop);
}

canvas.addEventListener("click", e => {
  const stop = stopAt(e);
  if (isClickable(stop)) moveTo(stop);
});

canvas.addEventListener("mousemove", e => {
  canvas.style.cursor = isClickable(stopAt(e)) ? "pointer" : "default";
});

// ---------- Drawing ----------

function update() {
  drawMap();
  drawMini();
  stepsText.textContent = player.path.length - 1;
  costText.textContent = player.cost;
  statusText.className = "status";
  statusText.textContent = player.finished
    ? `You reached Stop B with a total cost of ${player.cost}. Now choose your opponent.`
    : "Click a highlighted stop to drive there.";

  // Once you reach B, your route is locked and the opponents unlock
  document.getElementById("undo").disabled = player.finished || player.path.length <= 1;
  document.getElementById("restart").disabled = player.finished || player.path.length <= 1;
  setRivalLocked(!player.finished);
}

function drawRoad(p, q, color, width, dash = []) {
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(q.x, q.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawMap(now = performance.now()) {
  const { graph, start, goal, decor } = map;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Buildings, houses, and trees go under everything else
  drawDecor(ctx, decor);

  // Roads
  for (const road of graph.allRoads()) {
    const haunted = road.danger > 0;
    drawRoad(
      graph.stops.get(road.a),
      graph.stops.get(road.b),
      haunted ? "#a855f7" : "#4b5563",
      haunted ? 4 : 3,
      haunted ? [8, 6] : []
    );
  }

  // Player's route so far
  for (let i = 1; i < player.path.length; i++) {
    drawRoad(graph.stops.get(player.path[i - 1]), graph.stops.get(player.path[i]), "#22d3ee", 6);
  }

  // Where the jeepney is right now (between two stops while driving)
  let jeep = graph.stops.get(currentStop());
  if (drive) {
    const p = graph.stops.get(drive.from);
    const q = graph.stops.get(drive.to);
    const t = Math.min(1, (now - drive.start) / DRIVE_TIME);
    const ease = t * t * (3 - 2 * t); // speed up, then slow down
    jeep = { x: p.x + (q.x - p.x) * ease, y: p.y + (q.y - p.y) * ease };
    drawRoad(p, jeep, "#22d3ee", 6); // route line follows the jeepney
  }

  // Cost labels
  for (const road of graph.allRoads()) {
    const p = graph.stops.get(road.a);
    const q = graph.stops.get(road.b);
    const mx = (p.x + q.x) / 2;
    const my = (p.y + q.y) / 2;
    ctx.fillStyle = "#0b0d14";
    ctx.fillRect(mx - 16, my - 9, 32, 18);
    ctx.fillStyle = road.danger > 0 ? "#d8b4fe" : "#cbd5e1";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(road.cost, mx, my);
  }

  // Stops
  const here = currentStop();
  const nextStops = player.finished || drive ? new Set() : new Set(graph.neighbors(here).keys());

  for (const [id, s] of graph.stops) {
    const isStart = id === start;
    const isGoal = id === goal;

    // Yellow ring: stops you can click next
    if (nextStops.has(id)) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, isStart || isGoal ? 19 : 13, 0, Math.PI * 2);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(s.x, s.y, isStart || isGoal ? 14 : 8, 0, Math.PI * 2);
    ctx.fillStyle = isStart ? "#22c55e" : isGoal ? "#f59e0b" : "#e5e7eb";
    ctx.fill();

    if (isStart || isGoal) {
      ctx.fillStyle = "#0b0d14";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(isStart ? "A" : "B", s.x, s.y + 1);
    }
  }

  drawJeep(jeep.x, jeep.y);
  for (const g of ghosts) drawGhost(g, now);
}

// The jeepney picture points up, so turn it a quarter turn more than the road angle
function drawJeep(x, y) {
  const h = 46;
  const w = h * (jeepImage.width / jeepImage.height || 0.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading + Math.PI / 2);
  ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
  ctx.shadowBlur = 6;
  if (jeepImage.complete && jeepImage.naturalWidth > 0) {
    ctx.drawImage(jeepImage, -w / 2, -h / 2, w, h);
  }
  ctx.restore();
}

// A ghost floats up and fades out, showing the extra danger cost
function drawGhost(g, now) {
  const t = (now - g.start) / 1400;
  const x = g.x;
  const y = g.y - 20 - t * 30;
  ctx.save();
  ctx.globalAlpha = 1 - t;

  // Body: round head with a wavy bottom
  ctx.beginPath();
  ctx.arc(x, y - 4, 11, Math.PI, 0);
  ctx.lineTo(x + 11, y + 10);
  for (let i = 0; i < 4; i++) {
    const bx = x + 11 - (i + 1) * 5.5;
    ctx.quadraticCurveTo(bx + 2.75, y + (i % 2 ? 14 : 6), bx, y + 10);
  }
  ctx.closePath();
  ctx.fillStyle = "#f5f3ff";
  ctx.shadowColor = "#a855f7";
  ctx.shadowBlur = 12;
  ctx.fill();

  // Eyes
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#1e1b4b";
  ctx.beginPath();
  ctx.arc(x - 4, y - 4, 2, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 4, 2, 0, Math.PI * 2);
  ctx.fill();

  // Extra cost
  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#0b0d14";
  ctx.strokeText(`+${g.danger}`, x + 15, y);
  ctx.fillStyle = "#d8b4fe";
  ctx.fillText(`+${g.danger}`, x + 15, y);
  ctx.restore();
}

// ---------- Buttons ----------

document.getElementById("newMap").addEventListener("click", newMap);
document.getElementById("undo").addEventListener("click", undo);
document.getElementById("restart").addEventListener("click", restartRoute);

// Help popup: shown first when the page opens. Open again with "?",
// close with the X, a click outside, or Esc. Closing it starts the music.
const help = document.getElementById("help");

function closeHelp() {
  help.classList.add("hidden");
  startMusic();
}

document.getElementById("helpButton").addEventListener("click", () => help.classList.remove("hidden"));
document.getElementById("helpClose").addEventListener("click", closeHelp);
help.addEventListener("click", e => { if (e.target === help) closeHelp(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeHelp(); });

// Wait for the images, then draw the first map
loadDecorImages(newMap);
