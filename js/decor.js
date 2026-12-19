// Buildings, houses, and trees placed along the roads (decoration only, not part of the graph).

const DECOR_FILES = {
  buildings: { count: 22, path: "assets/buildings/building" },
  trees: { count: 23, path: "assets/trees/tree" },
  houses: { count: 11, path: "assets/houses/house" },
};

const decorImages = { buildings: [], trees: [], houses: [] };

// Load every image once, then call done()
function loadDecorImages(done) {
  const files = [];
  for (const [kind, { count, path }] of Object.entries(DECOR_FILES)) {
    for (let i = 1; i <= count; i++) files.push([kind, `${path}${i}.png`]);
  }

  let left = files.length;
  for (const [kind, src] of files) {
    const img = new Image();
    img.onload = img.onerror = () => {
      if (img.naturalWidth > 0) decorImages[kind].push(img);
      if (--left === 0) done();
    };
    img.src = src;
  }
}

// Shortest distance from point (px, py) to the road segment p-q
function distToSegment(px, py, p, q) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const len2 = dx * dx + dy * dy;
  let t = ((px - p.x) * dx + (py - p.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (p.x + t * dx), py - (p.y + t * dy));
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateDecor(graph, width, height) {
  const items = [];
  const roads = graph.allRoads().map(r => ({ p: graph.stops.get(r.a), q: graph.stops.get(r.b) }));
  const stops = [...graph.stops.values()];

  // Place one item if the spot is free. Returns true if placed.
  function tryPlace(kind, x, y, size, rotation) {
    if (x < size || y < size || x > width - size || y > height - size) return false;
    if (roads.some(r => distToSegment(x, y, r.p, r.q) < size / 2 + 6)) return false;     // not on a road
    if (stops.some(s => Math.hypot(s.x - x, s.y - y) < size / 2 + 16)) return false;     // not on a stop
    if (items.some(o => Math.hypot(o.x - x, o.y - y) < (o.size + size) * 0.45)) return false; // no overlap
    if (decorImages[kind].length === 0) return false;
    items.push({ img: pick(decorImages[kind]), x, y, size, rotation });
    return true;
  }

  // Walk along every road and call place(x, y, angle, nx, ny) at each spot
  function walkRoads(spacing, place) {
    for (const { p, q } of roads) {
      const length = Math.hypot(q.x - p.x, q.y - p.y);
      const angle = Math.atan2(q.y - p.y, q.x - p.x);
      const nx = -Math.sin(angle); // points away from the road
      const ny = Math.cos(angle);
      for (let d = 20; d < length - 20; d += spacing) {
        const x = p.x + Math.cos(angle) * d;
        const y = p.y + Math.sin(angle) * d;
        place(x, y, angle, nx, ny);
      }
    }
  }

  // Pass 1: buildings and trees next to the roads
  walkRoads(34, (x, y, angle, nx, ny) => {
    for (const side of [-1, 1]) {
      if (Math.random() < 0.3) continue;
      const isBuilding = Math.random() < 0.55;
      const size = isBuilding ? rand(24, 34) : rand(16, 24);
      const offset = size / 2 + 10;
      tryPlace(
        isBuilding ? "buildings" : "trees",
        x + nx * offset * side,
        y + ny * offset * side,
        size,
        isBuilding ? angle : Math.random() * Math.PI * 2
      );
    }
  });

  // Pass 2: houses (half the size of buildings) fill the gaps, in two rows
  walkRoads(16, (x, y, angle, nx, ny) => {
    for (const side of [-1, 1]) {
      for (const row of [0, 1]) {
        if (Math.random() < 0.25) continue;
        const size = rand(12, 17);
        const offset = size / 2 + 9 + row * 18;
        tryPlace("houses", x + nx * offset * side, y + ny * offset * side, size, angle);
      }
    }
  });

  return items;
}

function drawDecor(ctx, items) {
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (const it of items) {
    const scale = it.size / Math.max(it.img.width, it.img.height);
    const w = it.img.width * scale;
    const h = it.img.height * scale;
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(it.rotation);
    ctx.drawImage(it.img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  ctx.restore();
}
