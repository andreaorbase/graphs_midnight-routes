// Buildings and trees placed along the roads (decoration only, not part of the graph).

const BUILDING_COUNT = 22;
const TREE_COUNT = 23;

const decorImages = { buildings: [], trees: [] };

// Load every building and tree image once, then call done()
function loadDecorImages(done) {
  const files = [];
  for (let i = 1; i <= BUILDING_COUNT; i++) files.push(["buildings", `assets/buildings/building${i}.png`]);
  for (let i = 1; i <= TREE_COUNT; i++) files.push(["trees", `assets/trees/tree${i}.png`]);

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

// Walk along each road and try to place items on both sides of it
function generateDecor(graph, width, height) {
  const items = [];
  const roads = graph.allRoads().map(r => ({ p: graph.stops.get(r.a), q: graph.stops.get(r.b) }));
  const stops = [...graph.stops.values()];

  const spacing = 34;  // distance between spots along a road

  for (const { p, q } of roads) {
    const length = Math.hypot(q.x - p.x, q.y - p.y);
    const angle = Math.atan2(q.y - p.y, q.x - p.x);
    const nx = -Math.sin(angle); // direction pointing away from the road
    const ny = Math.cos(angle);

    for (let d = 24; d < length - 24; d += spacing) {
      for (const side of [-1, 1]) {
        if (Math.random() < 0.3) continue; // leave some gaps

        const isBuilding = Math.random() < 0.55;
        const size = isBuilding ? rand(24, 34) : rand(16, 24);
        const offset = size / 2 + 10;

        const x = p.x + Math.cos(angle) * d + nx * offset * side;
        const y = p.y + Math.sin(angle) * d + ny * offset * side;

        if (x < size || y < size || x > width - size || y > height - size) continue;

        // Not on top of any road
        if (roads.some(r => distToSegment(x, y, r.p, r.q) < size / 2 + 7)) continue;

        // Not too close to any stop
        if (stops.some(s => Math.hypot(s.x - x, s.y - y) < size / 2 + 16)) continue;

        // Not overlapping another item
        if (items.some(o => Math.hypot(o.x - x, o.y - y) < (o.size + size) * 0.45)) continue;

        const pool = isBuilding ? decorImages.buildings : decorImages.trees;
        if (pool.length === 0) continue;

        items.push({
          img: pool[Math.floor(Math.random() * pool.length)],
          x, y, size,
          // buildings face the road; trees get any rotation
          rotation: isBuilding ? angle : Math.random() * Math.PI * 2,
        });
      }
    }
  }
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
