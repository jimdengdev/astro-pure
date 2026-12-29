---
title: 'DAGs and Topological Sort'
publishDate: '2026-07-12T23:00:00'
description: 'What a DAG is, plus two classic topological sort implementations in Go: Kahn''s algorithm (BFS) and DFS backtracking, with complexity analysis.'
tags:
  - 'go'
  - 'algorithms'
  - 'graph-theory'
  - 'dag'
  - 'topological-sort'
  - 'notes'
  - 'backend'
comment: true
draft: false
language: 'English'
link: 'dag-topological-sort'
aiSummary: 'A directed acyclic graph (DAG) always has at least one topological ordering, and this post explains the concept and its key properties before implementing topological sort in Go two ways: Kahn''s algorithm, which repeatedly removes zero in-degree nodes, and DFS post-order reversal with three-state cycle detection. It compares the two approaches, solves LeetCode 207 (Course Schedule), and covers applications such as critical paths, task scheduling, and dependency resolution.'
---

## What Is a DAG?

A **DAG** (Directed Acyclic Graph) is a special kind of directed graph that satisfies two conditions:

1. **Directed**: every edge has a direction, pointing from its start to its end.
2. **Acyclic**: there is no path that starts at some vertex, follows the edge directions, and eventually returns to that same vertex.

```plain
    ┌───┐     ┌───┐     ┌───┐
    │ A │ ──▶ │ B │ ──▶ │ D │
    └───┘     └───┘     └───┘
      │         │         ▲
      │         ▼         │
    ┌───┐     ┌───┐       │
    │ C │ ──▶ │ E │ ──────┘
    └───┘     └───┘
```

The graph above is a classic DAG: the edges are directed, and no matter which node you start from, you can never get back to it.

### Key Properties of DAGs

- **A topological order exists**: a DAG always has at least one topological sorting.
- **Cycle detection**: if a directed graph can be topologically sorted, it is a DAG; otherwise it contains a cycle.
- **Longest path is tractable**: finding the longest path in a DAG is solvable in polynomial time (in general graphs it is NP-hard).
- **Partial orders**: a DAG naturally represents a partial order relation between elements.

## What Is Topological Sort?

**Topological sort** arranges all vertices of a DAG into a linear sequence such that for every directed edge `(u, v)` in the graph, `u` appears before `v` in the sequence.

In short: **if A points to B, then A must come before B.**

### Classic Use Cases

| Scenario | Dependency |
| ------------ | ---------------------------------- |
| Course planning | Course A is a prerequisite of course B |
| Build dependencies | Module B depends on module A's build output |
| Task scheduling | Task B can only start after task A finishes |
| Package management | Package B depends on package A, so A must be installed first |
| Data pipelines | Execution order between ETL tasks |

> [!note]
> The result of a topological sort is **not unique**. A DAG may have many valid topological orderings.

## Algorithm 1: Kahn's Algorithm (BFS)

The core idea of Kahn's algorithm is to **repeatedly remove nodes with in-degree 0**:

1. Compute the in-degree of every node.
2. Enqueue all nodes with in-degree 0.
3. Repeatedly dequeue a node and append it to the result sequence.
4. Decrement the in-degree of each of its neighbors; if a neighbor's in-degree becomes 0, enqueue it.
5. Repeat until the queue is empty.

If the final result contains every node, the graph is a DAG; otherwise it contains a cycle.

### Go Implementation

```go
package main

import "fmt"

// Graph is a directed graph (adjacency list + in-degree table)
type Graph struct {
	nodes    []string          // node list (insertion order preserved)
	adjList  map[string][]string // adjacency list
	inDegree map[string]int    // in-degree table
}

// NewGraph creates an empty graph
func NewGraph() *Graph {
	return &Graph{
		adjList:  make(map[string][]string),
		inDegree: make(map[string]int),
	}
}

// AddEdge adds a directed edge from -> to
func (g *Graph) AddEdge(from, to string) {
	// Initialize the in-degree of nodes seen for the first time
	if _, ok := g.inDegree[from]; !ok {
		g.inDegree[from] = 0
		g.nodes = append(g.nodes, from)
	}
	if _, ok := g.inDegree[to]; !ok {
		g.inDegree[to] = 0
		g.nodes = append(g.nodes, to)
	}

	g.adjList[from] = append(g.adjList[from], to)
	g.inDegree[to]++
}

// TopologicalSortKahn performs a topological sort with Kahn's algorithm
// It returns the sorted result and whether the graph is acyclic
func (g *Graph) TopologicalSortKahn() ([]string, bool) {
	// Copy the in-degree table so the original data is not modified
	inDegree := make(map[string]int, len(g.inDegree))
	for k, v := range g.inDegree {
		inDegree[k] = v
	}

	// Initialize the queue with every zero in-degree node
	queue := []string{}
	for _, node := range g.nodes {
		if inDegree[node] == 0 {
			queue = append(queue, node)
		}
	}

	result := []string{}
	for len(queue) > 0 {
		// Dequeue
		curr := queue[0]
		queue = queue[1:]
		result = append(result, curr)

		// Visit neighbors and decrement their in-degree
		for _, neighbor := range g.adjList[curr] {
			inDegree[neighbor]--
			if inDegree[neighbor] == 0 {
				queue = append(queue, neighbor)
			}
		}
	}

	// If the result contains every node, the graph is a DAG
	if len(result) == len(g.nodes) {
		return result, true
	}
	// Otherwise there is a cycle
	return result, false
}

func main() {
	g := NewGraph()
	// Build the DAG shown above
	g.AddEdge("A", "B")
	g.AddEdge("A", "C")
	g.AddEdge("B", "D")
	g.AddEdge("B", "E")
	g.AddEdge("C", "E")
	g.AddEdge("E", "D")

	result, ok := g.TopologicalSortKahn()
	if !ok {
		fmt.Println("The graph contains a cycle; topological sort is impossible")
		return
	}
	fmt.Println("Kahn topological sort result:", result)
	// Example output: [A B C E D] or [A C B E D], etc. (not unique)
}
```

### Complexity Analysis

| Dimension | Complexity |
| ---------- | ------------ |
| Time | \(O(V + E)\) |
| Space | \(O(V + E)\) |

Here \(V\) is the number of vertices and \(E\) is the number of edges. Every node and every edge is processed exactly once.

## Algorithm 2: DFS Backtracking

The core idea of the DFS approach is the **reverse of post-order traversal**:

1. Run DFS from every unvisited node.
2. When the DFS recursion returns (i.e. all of a node's neighbors have been fully visited), push the node onto a stack.
3. The order in which nodes pop off the stack is the topological sort result.

### Cycle Detection

During DFS, each node is in one of three states:

- **0 (unvisited)**: the node has not been visited yet.
- **1 (visiting)**: the node is currently being visited (it is on the recursion stack).
- **2 (done)**: the node and all of its successors have been fully visited.

If DFS encounters a node in state `1`, there is a **cycle** (a back edge has appeared on the current recursion path).

### Go Implementation

```go
package main

import "fmt"

const (
	unvisited = 0 // not yet visited
	visiting  = 1 // being visited (on the current recursion stack)
	done      = 2 // fully visited
)

// DFSGraph is a directed graph for the DFS approach
type DFSGraph struct {
	nodes   []string
	adjList map[string][]string
}

func NewDFSGraph() *DFSGraph {
	return &DFSGraph{
		adjList: make(map[string][]string),
	}
}

func (g *DFSGraph) AddEdge(from, to string) {
	if _, ok := g.adjList[from]; !ok {
		g.nodes = append(g.nodes, from)
	}
	if _, ok := g.adjList[to]; !ok {
		g.nodes = append(g.nodes, to)
	}
	g.adjList[from] = append(g.adjList[from], to)
}

// TopologicalSortDFS performs a topological sort with DFS
// It returns the sorted result and whether the graph is acyclic
func (g *DFSGraph) TopologicalSortDFS() ([]string, bool) {
	state := make(map[string]int, len(g.nodes))
	stack := []string{} // slice used as a stack; reversed at the end

	// dfs returns false when a cycle is detected
	var dfs func(node string) bool
	dfs = func(node string) bool {
		state[node] = visiting

		for _, neighbor := range g.adjList[node] {
			if state[neighbor] == visiting {
				// Reached a node that is still being visited -> cycle
				return false
			}
			if state[neighbor] == unvisited {
				if !dfs(neighbor) {
					return false
				}
			}
		}

		state[node] = done
		// Push in post-order
		stack = append(stack, node)
		return true
	}

	// Run DFS from every unvisited node
	for _, node := range g.nodes {
		if state[node] == unvisited {
			if !dfs(node) {
				return nil, false
			}
		}
	}

	// Reverse the stack to get the topological order
	result := make([]string, len(stack))
	for i, v := range stack {
		result[len(stack)-1-i] = v
	}
	return result, true
}

func main() {
	g := NewDFSGraph()
	g.AddEdge("A", "B")
	g.AddEdge("A", "C")
	g.AddEdge("B", "D")
	g.AddEdge("B", "E")
	g.AddEdge("C", "E")
	g.AddEdge("E", "D")

	result, ok := g.TopologicalSortDFS()
	if !ok {
		fmt.Println("The graph contains a cycle; topological sort is impossible")
		return
	}
	fmt.Println("DFS topological sort result:", result)
}
```

### Complexity Analysis

| Dimension | Complexity |
| ---------- | --------------------------- |
| Time | \(O(V + E)\) |
| Space | \(O(V)\) (recursion stack + state table) |

## Comparing the Two Algorithms

| Dimension | Kahn's Algorithm (BFS) | DFS Algorithm |
| -------- | ------------------------------ | ---------------------------------- |
| Core idea | Gradually delete zero in-degree nodes | Reverse of post-order traversal |
| Implementation | Iteration + queue | Recursion + stack |
| Cycle detection | Fewer result nodes than total nodes means a cycle | Encountering a `visiting` state during recursion means a cycle |
| Output character | Tends to emit "earlier-layer" nodes first | Tends to emit nodes at the tail of deep dependency chains first |
| Best for | Layered output, parallel scheduling | Cycle detection, critical paths |
| Recursion depth | No recursion; suits large graphs | Deep graphs may overflow the stack |

> [!tip]
> If you need the **lexicographically smallest topological order**, just replace the plain queue in Kahn's algorithm with a **priority queue** (min-heap), always taking the smallest-numbered zero in-degree node next.

## In Practice: The Course Schedule Problem

LeetCode 207, "Course Schedule", is a classic application of topological sort:

> You have to take `numCourses` courses this semester, labeled `0` to `numCourses - 1`. You are given an array `prerequisites`, where `prerequisites[i] = [a, b]` means that to take course `a` you must **first** take course `b`. Determine whether it is possible to finish all courses.

```go
func canFinish(numCourses int, prerequisites [][]int) bool {
	// Build the adjacency list and in-degree table
	adjList := make([][]int, numCourses)
	inDegree := make([]int, numCourses)

	for _, pre := range prerequisites {
		course, req := pre[0], pre[1]
		adjList[req] = append(adjList[req], course)
		inDegree[course]++
	}

	// Kahn's algorithm
	queue := []int{}
	for i := 0; i < numCourses; i++ {
		if inDegree[i] == 0 {
			queue = append(queue, i)
		}
	}

	count := 0
	for len(queue) > 0 {
		curr := queue[0]
		queue = queue[1:]
		count++

		for _, neighbor := range adjList[curr] {
			inDegree[neighbor]--
			if inDegree[neighbor] == 0 {
				queue = append(queue, neighbor)
			}
		}
	}

	return count == numCourses
}
```

## More Applications of DAGs

### Critical Path

In project management, a DAG represents task dependencies. The **critical path** is the longest path from start to finish, and it determines the shortest possible completion time of the project. Computing it means first topologically sorting the graph, then running dynamic programming for the longest path in topological order.

```go
// CriticalPath computes the critical path length (topological sort + DP)
// edges[i] = {from, to, weight}
func CriticalPath(n int, edges [][]int) int {
	adjList := make([][]int, n)
	inDegree := make([]int, n)
	weight := make(map[[2]int]int)

	for _, e := range edges {
		from, to, w := e[0], e[1], e[2]
		adjList[from] = append(adjList[from], to)
		inDegree[to]++
		weight[[2]int{from, to}] = w
	}

	// Topological sort
	queue := []int{}
	for i := 0; i < n; i++ {
		if inDegree[i] == 0 {
			queue = append(queue, i)
		}
	}

	dist := make([]int, n)
	for len(queue) > 0 {
		curr := queue[0]
		queue = queue[1:]
		for _, next := range adjList[curr] {
			w := weight[[2]int{curr, next}]
			if dist[curr]+w > dist[next] {
				dist[next] = dist[curr] + w
			}
			inDegree[next]--
			if inDegree[next] == 0 {
				queue = append(queue, next)
			}
		}
	}

	maxDist := 0
	for _, d := range dist {
		if d > maxDist {
			maxDist = d
		}
	}
	return maxDist
}
```

### Other Typical Applications

- **Git commit history**: Git's commit DAG is naturally a directed acyclic graph.
- **Spark / DAG scheduling**: task scheduling in big-data compute engines.
- **Blockchain DAGs**: projects like IOTA replace the traditional chain structure with a DAG.
- **Dependency injection containers**: frameworks like Spring use topological sort to decide bean initialization order.

## Summary

| Key point | Description |
| ---------- | ------------------------------------------------- |
| DAG definition | A directed, acyclic graph; a topological order always exists |
| Topological sort | Arranges DAG nodes into a linear sequence satisfying every edge's direction constraint |
| Kahn's algorithm | BFS-style; repeatedly removes zero in-degree nodes, with built-in cycle detection |
| DFS algorithm | Reverse post-order, with three-color marking for cycle detection |
| Time complexity | Both algorithms are \(O(V+E)\) |
| Core applications | Task scheduling, dependency resolution, course planning, critical paths |

Topological sort is one of the most practical algorithms in graph theory. Once you understand the two core ideas — "process zero in-degree nodes first" and "reverse the post-order" — dependency problems of all kinds become straightforward.
