// Rival panel: the small graph on the right, the 5 opponent buttons,
// the "how it thinks" animation, and the results card.

const mini = document.getElementById("mini");
const mctx = mini.getContext("2d");
const rivalPanel = document.getElementById("rivalPanel");
const rivalTitle = document.getElementById("rivalTitle");
const rivalButtons = document.getElementById("rivalButtons");
const rivalAbout = document.getElementById("rivalAbout");
const replayButton = document.getElementById("replay");
const speedSelect = document.getElementById("speed");
const resultsBox = document.getElementById("results");

let rival = null; // { info, result }
let timer = null;

// What the animation has shown so far
let view = { discovered: new Set(), expanded: new Set(), current: null, pathShown: 0 };

// ---------- Buttons ----------

for (const r of RIVALS) {
  const btn = document.createElement("button");
  btn.innerHTML = `<img class="jeep" alt=""><span class="label">${r.name}<small>${r.algo}</small></span>`;
  btn.dataset.id = r.id;
  btn.disabled = true;
  btn.addEventListener("click", () => chooseRival(r.id));
  rivalButtons.appendChild(btn);
}

// Give each opponent a different jeepney color, in random order
function shuffleJeepneyIcons() {
  const colors = shuffle([1, 2, 3, 4, 5]);
  [...rivalButtons.children].forEach((btn, i) => {
    btn.querySelector(".jeep").src = `assets/jeepneys/jeepney${colors[i]}.png`;
  });
}
shuffleJeepneyIcons();

replayButton.addEventListener("click", () => {
  if (rival) chooseRival(rival.info.id);
});

// ---------- Called by game.js ----------

function setRivalLocked(locked) {
  rivalPanel.classList.toggle("locked", locked);
  rivalTitle.textContent = locked ? "Reach Stop B to unlock opponents" : "Choose your opponent";
  for (const btn of rivalButtons.children) btn.disabled = locked;
  replayButton.disabled = locked || !rival;
}

function resetRival() {
  stopAnimation();
  rival = null;
  view = { discovered: new Set(), expanded: new Set(), current: null, pathShown: 0 };
  rivalAbout.textContent = "";
  resultsBox.classList.add("hidden");
  for (const btn of rivalButtons.children) btn.classList.remove("active");
  drawMini();
}

// ---------- Choosing a rival and animating ----------

function chooseRival(id) {
  stopAnimation();
  const info = RIVALS.find(r => r.id === id);
  rival = { info, result: info.run(map.graph, map.start, map.goal) };

  for (const btn of rivalButtons.children) btn.classList.toggle("active", btn.dataset.id === id);
  rivalAbout.textContent = `${info.name} (${info.algo}): ${info.about}`;
  resultsBox.classList.add("hidden");
  replayButton.disabled = false;

  view = { discovered: new Set(), expanded: new Set(), current: null, pathShown: 0 };
  drawMini();

  const events = rival.result.events;
  const path = rival.result.path;
  let i = 0;

  // Part 1: show each discover/expand step. Part 2: draw the final route road by road.
  timer = setInterval(() => {
    if (i < events.length) {
      const e = events[i++];
      if (e.type === "discover") view.discovered.add(e.stop);
      else {
        view.expanded.add(e.stop);
        view.current = e.stop;
      }
    } else if (view.pathShown < path.length - 1) {
      view.current = null;
      view.pathShown++;
    } else {
      stopAnimation();
      showResults();
    }
    drawMini();
  }, Number(speedSelect.value));
}

function stopAnimation() {
  if (timer) clearInterval(timer);
  timer = null;
}

// ---------- Results card ----------

function showResults() {
  const r = rival.result;
  const you = { cost: player.cost, steps: player.path.length - 1 };
  const best = dijkstra(map.graph, map.start, map.goal).cost;

  let verdict, cls;
  if (you.cost < r.cost) { verdict = "You win!"; cls = "win"; }
  else if (you.cost === r.cost) { verdict = "Tie. That counts as a win!"; cls = "tie"; }
  else { verdict = `You lose by ${you.cost - r.cost}.`; cls = "lose"; }

  resultsBox.innerHTML = `
    <table>
      <tr><th></th><th>You</th><th>${rival.info.name}</th></tr>
      <tr><td>Total cost</td><td>${you.cost}</td><td>${r.cost}</td></tr>
      <tr><td>Steps</td><td>${you.steps}</td><td>${r.path.length - 1}</td></tr>
      <tr><td>Stops explored</td><td>-</td><td>${r.explored}</td></tr>
    </table>
    <p class="verdict ${cls}">${verdict}</p>
    <p class="note">Cheapest possible cost on this map: ${best}. Try another opponent.</p>
  `;
  resultsBox.classList.remove("hidden");
}

// ---------- Drawing the small graph ----------

function miniLine(p, q, color, width, dash = []) {
  mctx.beginPath();
  mctx.moveTo(p.x, p.y);
  mctx.lineTo(q.x, q.y);
  mctx.strokeStyle = color;
  mctx.lineWidth = width;
  mctx.setLineDash(dash);
  mctx.stroke();
  mctx.setLineDash([]);
}

function drawMini() {
  if (!map) return;
  const { graph, start, goal } = map;
  mctx.clearRect(0, 0, mini.width, mini.height);

  // Roads (thicker than the main map, because this canvas is shown smaller)
  for (const road of graph.allRoads()) {
    const haunted = road.danger > 0;
    miniLine(graph.stops.get(road.a), graph.stops.get(road.b),
      haunted ? "#a855f7" : "#4b5563", haunted ? 6 : 5, haunted ? [14, 10] : []);
  }

  // Player's route, faint
  if (player) {
    mctx.globalAlpha = 0.45;
    for (let i = 1; i < player.path.length; i++) {
      miniLine(graph.stops.get(player.path[i - 1]), graph.stops.get(player.path[i]), "#22d3ee", 14);
    }
    mctx.globalAlpha = 1;
  }

  // Rival's route, drawn so far
  if (rival) {
    const path = rival.result.path;
    for (let i = 1; i <= view.pathShown; i++) {
      miniLine(graph.stops.get(path[i - 1]), graph.stops.get(path[i]), "#f97316", 9);
    }
  }

  // Cost labels
  mctx.font = "bold 20px sans-serif";
  mctx.textAlign = "center";
  mctx.textBaseline = "middle";
  for (const road of graph.allRoads()) {
    const p = graph.stops.get(road.a);
    const q = graph.stops.get(road.b);
    const mx = (p.x + q.x) / 2;
    const my = (p.y + q.y) / 2;
    mctx.fillStyle = "#0b0d14";
    mctx.fillRect(mx - 24, my - 13, 48, 26);
    mctx.fillStyle = road.danger > 0 ? "#d8b4fe" : "#cbd5e1";
    mctx.fillText(road.cost, mx, my);
  }

  // Stops: gray = untouched, yellow = waiting to check, blue = checked
  for (const [id, s] of graph.stops) {
    const big = id === start || id === goal;
    let color = "#6b7280";
    if (view.discovered.has(id)) color = "#facc15";
    if (view.expanded.has(id)) color = "#60a5fa";

    // White ring: the stop being checked right now
    if (id === view.current) {
      mctx.beginPath();
      mctx.arc(s.x, s.y, big ? 30 : 24, 0, Math.PI * 2);
      mctx.strokeStyle = "#ffffff";
      mctx.lineWidth = 5;
      mctx.stroke();
    }

    mctx.beginPath();
    mctx.arc(s.x, s.y, big ? 22 : 15, 0, Math.PI * 2);
    mctx.fillStyle = color;
    mctx.fill();

    if (big) {
      // A and B keep an outline in their own color
      mctx.strokeStyle = id === start ? "#22c55e" : "#f59e0b";
      mctx.lineWidth = 6;
      mctx.stroke();
      mctx.fillStyle = "#0b0d14";
      mctx.font = "bold 22px sans-serif";
      mctx.fillText(id === start ? "A" : "B", s.x, s.y + 1);
    }
  }
}
