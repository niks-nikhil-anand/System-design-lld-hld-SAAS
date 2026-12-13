export type AlgorithmFrame = {
  title: string;
  explanation: string;
  current?: number;
  low?: number;
  high?: number;
  found?: boolean;
  active?: number[];
  visited?: string[];
  queue?: string[];
  order?: string[];
  distances?: Record<string, string>;
};

export type AlgorithmDemo = {
  id: string;
  title: string;
  category: string;
  difficulty: "EASY" | "MED" | "HARD";
  complexity: string;
  space: string;
  description: string;
  visual: "graph" | "search" | "window" | "topology";
  frames: AlgorithmFrame[];
};

export const algorithmDemos: AlgorithmDemo[] = [
  {
    id: "dijkstra", title: "Dijkstra's Shortest Path", category: "Graphs", difficulty: "MED", complexity: "O((V+E) log V)", space: "O(V)", visual: "graph",
    description: "Find the shortest route from one source to every reachable node using a priority queue.",
    frames: [
      { title: "Start at A", explanation: "Set the source distance to 0. Every other distance starts at infinity.", current: 0, distances: { A: "0", B: "∞", C: "∞", D: "∞", E: "∞" } },
      { title: "Relax A's neighbors", explanation: "A → B costs 4 and A → C costs 2. Keep the smallest known distance for each neighbor.", current: 0, distances: { A: "0", B: "4", C: "2", D: "∞", E: "∞" } },
      { title: "Visit C next", explanation: "C has the smallest tentative distance (2). Its route to B improves B from 4 to 3.", current: 2, visited: ["A"], distances: { A: "0", B: "3", C: "2", D: "∞", E: "∞" } },
      { title: "Continue from B", explanation: "B is now the closest unvisited node. Relaxing its edges discovers D at distance 8.", current: 1, visited: ["A", "C"], distances: { A: "0", B: "3", C: "2", D: "8", E: "∞" } },
      { title: "Shortest paths found", explanation: "Repeatedly visiting the smallest tentative distance finalizes the shortest paths from A.", current: 4, visited: ["A", "C", "B", "D"], distances: { A: "0", B: "3", C: "2", D: "8", E: "10" } },
    ],
  },
  {
    id: "binary-search", title: "Binary Search on Answer", category: "Search", difficulty: "EASY", complexity: "O(log n)", space: "O(1)", visual: "search",
    description: "Halve a sorted search interval each step until the target value is found.",
    frames: [
      { title: "Check the middle", explanation: "The middle value is 16. It is smaller than 23, so discard the lower half.", low: 0, high: 6, current: 3 },
      { title: "Search the upper half", explanation: "The new middle is 31. It is larger than 23, so move the upper bound left.", low: 4, high: 6, current: 5 },
      { title: "Target found", explanation: "The remaining middle value is 23, matching the target.", low: 4, high: 4, current: 4, found: true },
    ],
  },
  {
    id: "sliding-window", title: "Sliding Window Maximum", category: "Arrays", difficulty: "HARD", complexity: "O(n)", space: "O(k)", visual: "window",
    description: "Track the maximum in every window of size three with a monotonic deque.",
    frames: [
      { title: "First window · max 3", explanation: "For [1, 3, -1], the deque keeps indices in decreasing value order. The front is the maximum.", active: [0, 1, 2], current: 1 },
      { title: "Slide right · max 3", explanation: "Drop the expired index 0. The window [3, -1, -3] still has 3 at the front.", active: [1, 2, 3], current: 1 },
      { title: "Slide right · max 5", explanation: "The new value 5 removes smaller values from the deque back, then becomes the next maximum.", active: [2, 3, 4], current: 4 },
      { title: "Slide right · keep 5", explanation: "The window is now [-3, 5, 3]. The previous maximum is still inside the window.", active: [3, 4, 5], current: 4 },
      { title: "Last window · max 6", explanation: "The final window [5, 3, 6] has 6 at the front. The output is [3, 3, 5, 5, 6].", active: [4, 5, 6], current: 6 },
    ],
  },
  {
    id: "topological-sort", title: "Topological Sort (Kahn)", category: "Graphs", difficulty: "MED", complexity: "O(V+E)", space: "O(V)", visual: "topology",
    description: "Order a directed acyclic graph by repeatedly removing nodes with zero incoming edges.",
    frames: [
      { title: "Initialize the queue", explanation: "A and B have no incoming edges, so either can be processed first.", queue: ["A", "B"], order: [] },
      { title: "Remove A", explanation: "Append A to the result. C still depends on B, so only B remains in the queue.", queue: ["B"], order: ["A"], current: 0 },
      { title: "Remove B", explanation: "Append B. Its outgoing edge also points to C, which is now ready to process.", queue: ["C"], order: ["A", "B"], current: 1 },
      { title: "Finish the ordering", explanation: "Process C, then D. Every node appears once, so the graph is acyclic.", queue: [], order: ["A", "B", "C", "D"], current: 3 },
    ],
  },
];
