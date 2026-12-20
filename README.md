# Midnight Route

A spooky jeepney race through a city after midnight. The player drives from Stop A to Stop B and tries to get there with the lowest total cost. After reaching B, the player picks a rival driver powered by a graph algorithm and watches it solve the same map.

CMSC 142 Final Project: Graph Application.

**Play it here:** https://andreaorbase.github.io/graphs_midnight-routes/

**Group members:**
- Bentazal, Feahmar Jean
- Layos, Queen Iris
- Orbase, Andrea Mae

![Midnight Route screenshot](docs/screenshot.png)

## Problem

CS students learn BFS, DFS, Dijkstra, and A* from slides and code, but it is hard to see how they behave differently on the same map. Midnight Route makes them race on the same graph and shows each one's route, cost, and stops explored side by side.

**Users:** CS students learning pathfinding algorithms (main), and casual players.

## Why a Graph

A road network is stops connected by roads, and each road has a cost. Finding the cheapest way from one stop to another is a shortest-path problem on a weighted graph. A graph is the natural fit: stops are nodes, roads are edges, and costs are edge weights.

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

## How to Play

1. Click a stop with a yellow ring to drive there. Click the ? button in the bottom-right corner for a quick guide. Only stops connected to your current stop can be clicked.
2. Use Undo or Restart Route if you change your mind.
3. When you reach Stop B, your route is locked and the opponents unlock.
4. Pick one of the 5 rivals. The small graph on the right shows how it thinks: from each stop it checks, the search spreads along all of that stop's roads at once. Yellow stops are waiting to be checked, blue stops and roads have been searched, and its final route is drawn in orange.
5. The results card compares your cost and steps with the rival's. You can then pick another rival on the same map.

## Rules

- All road costs are shown before choosing.
- The player can revisit stops, but every road taken adds to the total cost.
- The lowest total cost from A to B wins. Against Dijkstra or A*, a tie is the best possible result and counts as a win.

## Features

- New random map every game
- Jeepney drives along each road (1 second per stop), with a ghost pop-up showing the extra cost on haunted roads
- Steps and total cost counter while driving
- Rivals unlock after reaching B, so the player cannot copy them
- Step-by-step animation of each algorithm, with Replay and speed control
- Results card: total cost, steps, stops explored, and Win, Tie, or Lose
- Shows the cheapest possible cost on the map after each result
- Background music and sound effects, with a volume panel (speaker button, bottom-right)

## Project Structure

```
index.html          Page layout
css/style.css       Styles
assets/             Images (backdrop, jeepneys, buildings, houses, trees) and audio
js/graph.js         Graph class (adjacency list) and map generation
js/decor.js         Places buildings, houses, and trees along the roads
js/algorithms.js    DFS, BFS, Greedy Best-First, Dijkstra, A*
js/audio.js         Music, sound effects, and volume panel
js/rival.js         Opponent buttons, algorithm animation, results card
js/game.js          Main map drawing and player controls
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
