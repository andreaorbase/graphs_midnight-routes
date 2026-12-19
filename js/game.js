// Canvas drawing, player controls, race flow, stats card, and replay.
// For now: draws a random map. Click "New Map" for another one.

const canvas = document.getElementById("map");
const ctx = canvas.getContext("2d");

let map;

function newMap() {
  map = generateMap();
  map.decor = generateDecor(map.graph, canvas.width, canvas.height);
  drawMap(map);
}

function drawMap({ graph, start, goal, decor }) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Buildings and trees go under everything else
  drawDecor(ctx, decor);

  // Roads
  for (const road of graph.allRoads()) {
    const p = graph.stops.get(road.a);
    const q = graph.stops.get(road.b);
    const haunted = road.danger > 0;

    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.strokeStyle = haunted ? "#a855f7" : "#4b5563";
    ctx.lineWidth = haunted ? 4 : 3;
    ctx.setLineDash(haunted ? [8, 6] : []);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cost label at the middle of the road
    const mx = (p.x + q.x) / 2;
    const my = (p.y + q.y) / 2;
    ctx.fillStyle = "#0b0d14";
    ctx.fillRect(mx - 16, my - 9, 32, 18);
    ctx.fillStyle = haunted ? "#d8b4fe" : "#cbd5e1";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(road.cost, mx, my);
  }

  // Stops
  for (const [id, s] of graph.stops) {
    const isStart = id === start;
    const isGoal = id === goal;
    ctx.beginPath();
    ctx.arc(s.x, s.y, isStart || isGoal ? 14 : 8, 0, Math.PI * 2);
    ctx.fillStyle = isStart ? "#22c55e" : isGoal ? "#f59e0b" : "#e5e7eb";
    ctx.fill();

    if (isStart || isGoal) {
      ctx.fillStyle = "#0b0d14";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText(isStart ? "A" : "B", s.x, s.y + 1);
    }
  }
}

document.getElementById("newMap").addEventListener("click", newMap);

// Wait for the building and tree images, then draw the first map
loadDecorImages(newMap);
