// Graph class (adjacency list) and random map generation.

class Graph {
  constructor() {
    this.stops = new Map(); // id -> { x, y }
    this.adj = new Map();   // id -> Map(neighborId -> { cost, danger })
  }

  addStop(id, x, y) {
    this.stops.set(id, { x, y });
    this.adj.set(id, new Map());
  }

  addRoad(a, b, cost = 0, danger = 0) {
    this.adj.get(a).set(b, { cost, danger });
    this.adj.get(b).set(a, { cost, danger }); // undirected
  }

  removeRoad(a, b) {
    this.adj.get(a).delete(b);
    this.adj.get(b).delete(a);
  }

  setRoad(a, b, cost, danger) {
    this.adj.get(a).set(b, { cost, danger });
    this.adj.get(b).set(a, { cost, danger });
  }

  neighbors(id) {
    return this.adj.get(id); // Map(neighborId -> { cost, danger })
  }

  // Each road listed once
  allRoads() {
    const roads = [];
    for (const [a, edges] of this.adj) {
      for (const [b, info] of edges) {
        if (a < b) roads.push({ a, b, ...info });
      }
    }
    return roads;
  }

  // Straight-line distance between two stops
  distance(a, b) {
    const p = this.stops.get(a);
    const q = this.stops.get(b);
    return Math.hypot(p.x - q.x, p.y - q.y);
  }
}

// BFS: all stops that can be reached from start
function bfsVisit(graph, start) {
  const visited = new Set([start]);
  const queue = [start];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const next of graph.neighbors(current).keys()) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return visited;
}

// BFS: can we get from start to goal?
function bfsReachable(graph, start, goal) {
  return bfsVisit(graph, start).has(goal);
}

// Build a random city map on a jittered grid.
function generateMap(cols = 6, rows = 4, cell = 140) {
  const graph = new Graph();

  // 1. Stops on a grid, nudged a little so it looks less perfect
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cell + 80 + rand(-35, 35);
      const y = r * cell + 90 + rand(-35, 35);
      graph.addStop(r * cols + c, x, y);
    }
  }

  // 2. Roads to the right and bottom neighbors (city blocks)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = r * cols + c;
      if (c < cols - 1) graph.addRoad(id, id + 1);
      if (r < rows - 1) graph.addRoad(id, id + cols);
    }
  }

  const start = 0;               // Stop A: top-left
  const goal = rows * cols - 1;  // Stop B: bottom-right

  // 3. Remove about 25% of roads, but keep every stop reachable
  //    (so A can always reach B, and no stop is left stranded)
  const roads = shuffle(graph.allRoads());
  const toRemove = Math.floor(roads.length * 0.25);
  for (const road of roads.slice(0, toRemove)) {
    graph.removeRoad(road.a, road.b);
    if (bfsVisit(graph, start).size < graph.stops.size) graph.addRoad(road.a, road.b);
  }

  // 4. Cost = road length + ghost danger
  //    Traps: ghosts like roads that head straight toward B, because those
  //    are the "obvious" roads that BFS and Greedy are tempted to take.
  const allRoads = graph.allRoads();
  const hauntedTarget = Math.round(allRoads.length * 0.3);
  const haunted = new Set();

  // How much a road moves you toward B (0 = sideways, 1 = straight at B)
  function towardGoal(road) {
    const progress = Math.abs(graph.distance(road.a, goal) - graph.distance(road.b, goal));
    return progress / graph.distance(road.a, road.b);
  }

  // Most ghosts (about 70%) go on roads that point toward B
  for (const road of shuffle([...allRoads])) {
    if (haunted.size >= hauntedTarget * 0.7) break;
    if (towardGoal(road) > 0.6 && Math.random() < 0.6) haunted.add(road);
  }

  // Fill the rest with random haunted roads
  for (const road of shuffle([...allRoads])) {
    if (haunted.size >= hauntedTarget) break;
    haunted.add(road);
  }

  for (const road of allRoads) {
    const length = graph.distance(road.a, road.b);
    const danger = haunted.has(road) ? Math.round(rand(60, 150)) : 0;
    // Round up so cost is never less than length (keeps A* correct)
    graph.setRoad(road.a, road.b, Math.ceil(length) + danger, danger);
  }

  return { graph, start, goal };
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

// Fisher-Yates shuffle
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
