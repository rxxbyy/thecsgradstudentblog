---
title: Una cola y un camino mínimo
summary: Cómo separar un grafo en niveles con unas líneas de Python.
lang: es
pair: graph
path: grafo
art: graph
date: 2026-12-10
tags: [algorithms]
status: example
---
## Un grafo pequeño

Imagina cuatro paradas. La primera tiene dos vecinas y la segunda tiene una conexión más. Cada trayecto entre paradas contiguas toma el mismo tiempo.

## Seguir la cola

Marca cada parada al añadirla a la cola. Así evitas que dos rutas distintas agreguen la misma parada dos veces.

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

## Contar el trabajo

Cada vértice alcanzable entra en la cola una vez. Cada arista saliente se revisa una vez.[^edge]

$$
T = O(|V| + |E|)
$$

[^edge]: Una arista no dirigida suele aparecer en ambas listas de adyacencia.
