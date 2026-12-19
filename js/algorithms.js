// Rival drivers: DFS, BFS, Greedy Best-First Search, Dijkstra, A*.
//
// Every algorithm returns:
//   path      - list of stop ids from start to goal
//   cost      - total cost of that path
//   explored  - how many stops it expanded (took out of its stack/queue and checked)
//   events    - what it did, in order, for the animation:
//               { type: "discover", stop, from }  stop was added to the stack/queue,
//                                                found by looking along the road from "from"
//               { type: "expand", stop }    stop was taken out and checked

// Follow parent links back from goal to start
function buildPath(parent, goal) {
  const path = [goal];
  while (parent.has(path[0])) path.unshift(parent.get(path[0]));
  return path;
}

function pathCost(graph, path) {
  let cost = 0;
  for (let i = 1; i < path.length; i++) cost += graph.neighbors(path[i - 1]).get(path[i]).cost;
  return cost;
}

function result(graph, parent, goal, explored, events) {
  const path = buildPath(parent, goal);
  return { path, cost: pathCost(graph, path), explored, events };
}

// ---------- DFS: go as deep as possible first (uses a stack) ----------
function dfs(graph, start, goal) {
  const stack = [start];
  const parent = new Map();
  const seen = new Set([start]);
  const done = new Set();
  const events = [{ type: "discover", stop: start }];

  while (stack.length > 0) {
    const current = stack.pop(); // last in, first out
    if (done.has(current)) continue;
    done.add(current);
    events.push({ type: "expand", stop: current });
    if (current === goal) break;

    for (const next of graph.neighbors(current).keys()) {
      if (!done.has(next)) {
        if (!seen.has(next)) events.push({ type: "discover", stop: next, from: current });
        seen.add(next);
        parent.set(next, current); // latest parent wins, like a real DFS
        stack.push(next);
      }
    }
  }
  return result(graph, parent, goal, done.size, events);
}

// ---------- BFS: fewest stops, ignores cost (uses a queue) ----------
function bfs(graph, start, goal) {
  const queue = [start];
  const parent = new Map();
  const seen = new Set([start]);
  const events = [{ type: "discover", stop: start }];
  let explored = 0;

  while (queue.length > 0) {
    const current = queue.shift(); // first in, first out
    explored++;
    events.push({ type: "expand", stop: current });
    if (current === goal) break;

    for (const next of graph.neighbors(current).keys()) {
      if (!seen.has(next)) {
        seen.add(next);
        parent.set(next, current);
        queue.push(next);
        events.push({ type: "discover", stop: next, from: current });
      }
    }
  }
  return result(graph, parent, goal, explored, events);
}

// ---------- Shared engine for Greedy, Dijkstra, and A* ----------
// They all take out the stop with the lowest "priority" next.
// Only the priority formula is different:
//   Greedy:   h          (straight-line distance to goal)
//   Dijkstra: g          (cost so far)
//   A*:       g + h
function bestFirst(graph, start, goal, priority) {
  const h = stop => graph.distance(stop, goal);
  const g = new Map([[start, 0]]);
  const parent = new Map();
  const done = new Set();
  const open = new Map([[start, priority(0, h(start))]]); // stop -> priority
  const events = [{ type: "discover", stop: start }];

  while (open.size > 0) {
    // Pick the stop with the lowest priority (simple scan; the map is small)
    let current = null;
    for (const [stop, p] of open) {
      if (current === null || p < open.get(current)) current = stop;
    }
    open.delete(current);
    done.add(current);
    events.push({ type: "expand", stop: current });
    if (current === goal) break;

    for (const [next, road] of graph.neighbors(current)) {
      if (done.has(next)) continue;
      const newG = g.get(current) + road.cost;
      if (!g.has(next) || newG < g.get(next)) {
        if (!open.has(next)) events.push({ type: "discover", stop: next, from: current });
        g.set(next, newG);
        parent.set(next, current);
        open.set(next, priority(newG, h(next)));
      }
    }
  }
  return result(graph, parent, goal, done.size, events);
}

function greedy(graph, start, goal) {
  return bestFirst(graph, start, goal, (g, h) => h);
}

function dijkstra(graph, start, goal) {
  return bestFirst(graph, start, goal, (g, h) => g);
}

function aStar(graph, start, goal) {
  return bestFirst(graph, start, goal, (g, h) => g + h);
}

const RIVALS = [
  { id: "dfs", name: "Wanderer", algo: "DFS", run: dfs,
    about: "Goes as deep as it can down one road before trying others. Finds a route, not the best one." },
  { id: "bfs", name: "Stop Counter", algo: "BFS", run: bfs,
    about: "Finds the route with the fewest stops, but ignores road costs." },
  { id: "greedy", name: "Hasty", algo: "Greedy Best-First", run: greedy,
    about: "Always moves to the stop that looks closest to B. Easily tricked by ghost traps." },
  { id: "dijkstra", name: "Navigator", algo: "Dijkstra", run: dijkstra,
    about: "Always finds the cheapest route by checking stops in order of cost so far." },
  { id: "astar", name: "Ghost Whisperer", algo: "A*", run: aStar,
    about: "Finds the cheapest route like Dijkstra, but uses distance to B as a guide, so it checks fewer stops." },
];
