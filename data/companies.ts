export type InterviewRound = { name: string; focus: string; duration: string; level: string };

export type CompanyPrep = {
  id: string;
  name: string;
  logo: string;
  sector: string;
  difficulty: "EASY" | "MED" | "HARD";
  focus: string[];
  summary: string;
  rounds: InterviewRound[];
  questions: string[];
  topics: string[];
  signal: string;
};

export const companyPrep: CompanyPrep[] = [
  {
    id: "google", name: "Google", logo: "/logo/google_2702602.png", sector: "Search · Cloud · AI", difficulty: "HARD", focus: ["DSA", "System Design"],
    summary: "Practice clear problem solving, strong fundamentals, and system design trade-offs. Explain the path you take, not just the final answer.",
    rounds: [
      { name: "Technical screen", focus: "Data structures, algorithms, and communication", duration: "45 min", level: "Coding" },
      { name: "Coding interviews", focus: "Problem solving, correctness, and complexity", duration: "2 × 45 min", level: "Coding" },
      { name: "System design", focus: "Requirements, APIs, data model, scaling, and trade-offs", duration: "45 min", level: "Design" },
      { name: "Googleyness & leadership", focus: "Collaboration, ownership, and how you handle ambiguity", duration: "45 min", level: "Behavioral" },
    ],
    questions: ["Design a globally available URL shortener", "Find the shortest route through a weighted graph", "How would you make a service resilient to a zone failure?"],
    topics: ["Graph algorithms", "Load balancing", "Caching"], signal: "Strong fundamentals with explicit trade-off reasoning",
  },
  {
    id: "amazon", name: "Amazon", logo: "/logo/Amazon.png", sector: "Commerce · AWS · Devices", difficulty: "HARD", focus: ["Leadership Principles", "System Design"],
    summary: "Combine coding and architecture practice with concise stories about ownership, customer impact, and decisions made under constraints.",
    rounds: [
      { name: "Online assessment", focus: "Coding exercises and work-style scenarios", duration: "60–90 min", level: "Coding" },
      { name: "Technical screen", focus: "Algorithms, edge cases, and testing", duration: "60 min", level: "Coding" },
      { name: "System design", focus: "Capacity, service boundaries, reliability, and cost", duration: "60 min", level: "Design" },
      { name: "Interview loop", focus: "Technical rounds and Leadership Principle examples", duration: "4–5 rounds", level: "Mixed" },
    ],
    questions: ["Design a package tracking service", "Build a rate limiter for public APIs", "Tell me about a decision you changed after customer feedback."],
    topics: ["Rate limiting", "Queueing", "Database partitioning"], signal: "Customer impact, ownership, and measurable decisions",
  },
  {
    id: "flipkart", name: "Flipkart", logo: "/logo/flipkart.png", sector: "Commerce · Logistics · Payments", difficulty: "MED", focus: ["Machine Coding", "System Design"],
    summary: "Practice translating product requirements into a working design, with attention to maintainable code and high-traffic commerce flows.",
    rounds: [
      { name: "Coding screen", focus: "DSA fundamentals and implementation clarity", duration: "60 min", level: "Coding" },
      { name: "Machine coding", focus: "Working implementation, interfaces, and extensibility", duration: "90 min", level: "Build" },
      { name: "Low-level design", focus: "Domain model, object boundaries, and patterns", duration: "60 min", level: "Design" },
      { name: "High-level design", focus: "Catalog, inventory, orders, and traffic spikes", duration: "60 min", level: "Design" },
    ],
    questions: ["Model an inventory reservation flow", "Design a flash-sale checkout system", "Implement a pluggable promotion engine."],
    topics: ["Low-level design", "Inventory systems", "Caching"], signal: "Practical design that stays understandable as requirements grow",
  },
  {
    id: "atlassian", name: "Atlassian", logo: "/logo/atlassian.png", sector: "Developer tools · Collaboration", difficulty: "MED", focus: ["Coding", "Values"],
    summary: "Show thoughtful coding and collaborative problem solving. Be ready to explain how you balance product needs, engineering quality, and team outcomes.",
    rounds: [
      { name: "Coding screen", focus: "Problem solving and readable implementation", duration: "60 min", level: "Coding" },
      { name: "Technical interviews", focus: "Coding, design decisions, and engineering judgment", duration: "2–3 rounds", level: "Mixed" },
      { name: "System design", focus: "Collaboration products, scale, and consistency trade-offs", duration: "60 min", level: "Design" },
      { name: "Values conversation", focus: "Teamwork, openness, and learning from feedback", duration: "45 min", level: "Behavioral" },
    ],
    questions: ["Design a collaborative document editor", "How would you handle conflicting edits?", "Describe a time you improved a team's engineering practice."],
    topics: ["Conflict resolution", "Real-time collaboration", "Consistency models"], signal: "Clear communication and pragmatic collaboration",
  },
  {
    id: "meta", name: "Meta", logo: "/logo/meta_6033716.png", sector: "Social · Messaging · Infrastructure", difficulty: "HARD", focus: ["DSA", "System Design"],
    summary: "Build speed and precision in coding rounds, then connect product scale to concrete data, fan-out, and availability decisions.",
    rounds: [
      { name: "Recruiter screen", focus: "Role fit, experience, and interview expectations", duration: "30 min", level: "Intro" },
      { name: "Coding interviews", focus: "Algorithms, implementation speed, and communication", duration: "2 × 45 min", level: "Coding" },
      { name: "System design", focus: "Product scale, data flow, storage, and reliability", duration: "45 min", level: "Design" },
      { name: "Behavioral interview", focus: "Impact, collaboration, and handling disagreement", duration: "45 min", level: "Behavioral" },
    ],
    questions: ["Design a news feed for a social network", "How would you deliver a message to a large group?", "Find the top K items in a live stream."],
    topics: ["Feed fan-out", "Graph algorithms", "Sharding"], signal: "Product-aware systems thinking backed by clear technical choices",
  },
  {
    id: "uber", name: "Uber", logo: "/logo/uber.svg", sector: "Mobility · Delivery · Maps", difficulty: "HARD", focus: ["Backend", "System Design"],
    summary: "Prepare for backend problems involving location, matching, and real-time state. Make latency and failure behavior part of the design discussion.",
    rounds: [
      { name: "Technical screen", focus: "Coding, data structures, and practical problem solving", duration: "60 min", level: "Coding" },
      { name: "Backend deep dive", focus: "Service design, APIs, persistence, and operations", duration: "60 min", level: "Backend" },
      { name: "System design", focus: "Geospatial lookup, matching, and real-time updates", duration: "60 min", level: "Design" },
      { name: "Collaboration round", focus: "Ownership, incident response, and cross-team work", duration: "45 min", level: "Behavioral" },
    ],
    questions: ["Design a driver-rider matching service", "How would you index nearby drivers?", "Design a location update pipeline with low latency."],
    topics: ["Geospatial indexing", "Load balancing", "Event streams"], signal: "Low-latency design with explicit failure and operational thinking",
  },
];

export const companyTracks = ["All", "System Design", "DSA", "Backend", "Leadership Principles", "Machine Coding", "Values"];
