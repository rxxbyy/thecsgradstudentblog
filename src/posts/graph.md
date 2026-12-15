---
title: A queue and a shortest path
summary: How a few lines of Python separate a graph into layers.
lang: en
pair: graph
path: graph
art: graph
date: 2026-12-10
tags: [algorithms]
status: example
---
## A tiny graph

Imagine four stops. The first has two neighbors and the second has one more connection. Every trip between adjacent stops takes the same time.

## Follow the queue

Mark a stop when it enters the queue. This keeps two different routes from adding the same stop twice.

```python
from collections import deque

def distances(graph, start):
    queue = deque([start])
    seen = {start: 0}
    while queue:
        here = queue.popleft()
        for neighbor in graph[here]:
            if neighbor not in seen:
                seen[neighbor] = seen[here] + 1
                queue.append(neighbor)
    return seen
```

## Count the work

Each reachable vertex enters the queue once. Each outgoing edge gets checked once.[^edge]

$$
T = O(|V| + |E|)
$$

[^edge]: An undirected edge is usually stored in both adjacency lists.
