# Midnight Route

A spooky jeepney race through a city after midnight. The player drives from Stop A to Stop B and tries to get there with the lowest total cost. Before each race, the player picks a rival driver powered by a graph algorithm, and both drive the same map.

CMSC 142 Final Project: Graph Application.

## Problem

CS students learn BFS, DFS, Dijkstra, and A* from slides and code, but it is hard to see how they behave differently on the same map. Midnight Route makes them race on the same graph and shows each one's route, cost, and stops explored side by side.

**Users:** CS students learning pathfinding algorithms (main), and casual players.

## Graph Model

- **Nodes:** jeepney stops, each with an (x, y) position
- **Edges:** roads between stops
- **Weight:** cost = road length + danger (danger >= 0)
- **Type:** undirected, weighted
- **Storage:** adjacency list in JavaScript (no graph library)
- **Map generation:** stops are placed on a grid and nudged randomly, then connected to their neighbors. About 25% of roads are removed, and BFS checks after each removal that every stop is still reachable. About 30% of roads are haunted, with most ghosts placed on roads that head straight toward B, so the obvious route is often a trap.

## Rival Drivers

| Driver | Algorithm | What it shows |
|---|---|---|
| Wanderer | DFS | Finds a route, not the best one |
| Stop Counter | BFS | Fewest stops, ignores road costs |
| Hasty | Greedy Best-First Search | Greedy choices can lead into traps |
| Navigator | Dijkstra | Always finds the cheapest route, explores many stops |
| Ghost Whisperer | A* | Same cheapest cost as Dijkstra, explores fewer stops |

A* uses straight-line distance to Stop B as its heuristic. Since every road costs at least its length, the heuristic never overestimates, so A* always finds the cheapest route.

"Stops explored" means the stops an algorithm expands (removes from its queue or stack).

## Rules

- All road costs are shown before choosing.
- The player can revisit stops, but every road taken adds to the total cost.
- The lowest total cost from A to B wins. Against Dijkstra or A*, a tie is the best possible result and counts as a win.

## Features

- New random map every game
- Pick a rival, then both drive the same map
- Stats card: total cost, number of stops, stops explored
- Replay of the player's route next to the rival's route

## Project Structure

```
index.html          Page layout
css/style.css       Styles
assets/             Building, house, and tree images (decoration only)
js/graph.js         Graph class (adjacency list) and map generation
js/decor.js         Places buildings, houses, and trees along the roads
js/algorithms.js    DFS, BFS, Greedy Best-First, Dijkstra, A*
js/game.js          Canvas drawing, player controls, race and replay
```

## Setup and Run

No install or build step is needed.

1. Clone the repo:
   ```
   git clone https://github.com/andreaorbase/graphs_midnight-routes.git
   ```
2. Open `index.html` in a browser.

For live reload while coding, open the folder in VS Code and use the Live Server extension.

## Limitation

Maps are randomly generated, not real city streets. Each road has only one cost, while real driving involves more factors such as traffic, time, and passengers.
