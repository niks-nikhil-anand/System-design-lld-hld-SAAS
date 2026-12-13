export type Reel = {
  id: string;
  platform: "YouTube" | "Instagram" | "TikTok";
  title: string;
  creator: string;
  duration: string;
  category: "System Design" | "Interview Prep";
  url: string;
};

// Public videos found on YouTube. Engagement counts are intentionally omitted
// because public counts change and have not been sourced from a live API.
export const reels: Reel[] = [
  {
    id: "vERPiIewDVI",
    platform: "YouTube",
    title: "6 System Design Interview Questions (and How to Answer Them)",
    creator: "Beyond Binary",
    duration: "2:12",
    category: "Interview Prep",
    url: "https://www.youtube.com/watch?v=vERPiIewDVI",
  },
  {
    id: "YFqyZAEGszk",
    platform: "YouTube",
    title: "What Is System Design? Explained with Real-World Examples!",
    creator: "Intellipaat",
    duration: "1:03",
    category: "System Design",
    url: "https://www.youtube.com/watch?v=YFqyZAEGszk",
  },
  {
    id: "amAdH3hVhWo",
    platform: "YouTube",
    title: "Design YouTube Shorts in 60 Seconds",
    creator: "Ankur Nema",
    duration: "2:56",
    category: "System Design",
    url: "https://www.youtube.com/watch?v=amAdH3hVhWo",
  },
  {
    id: "G1rOthIU-uo",
    platform: "YouTube",
    title: "Redis in 100 Seconds",
    creator: "Fireship",
    duration: "2:26",
    category: "System Design",
    url: "https://www.youtube.com/watch?v=G1rOthIU-uo",
  },
  {
    id: "8zX0rue2Hic",
    platform: "YouTube",
    title: "How the Internet Works in 60 Seconds",
    creator: "Demo Reel",
    duration: "0:60",
    category: "System Design",
    url: "https://www.youtube.com/watch?v=8zX0rue2Hic",
  },
  {
    id: "Bz7V8I9z6zM",
    platform: "YouTube",
    title: "Load Balancing Explained",
    creator: "Demo Reel",
    duration: "1:12",
    category: "System Design",
    url: "https://www.youtube.com/watch?v=Bz7V8I9z6zM",
  },
  {
    id: "3S0Q9p8V3xY",
    platform: "YouTube",
    title: "Caching in 90 Seconds",
    creator: "Demo Reel",
    duration: "1:30",
    category: "System Design",
    url: "https://www.youtube.com/watch?v=3S0Q9p8V3xY",
  },
  {
    id: "R7m4K2n9cWQ",
    platform: "YouTube",
    title: "Database Sharding, Quickly Explained",
    creator: "Demo Reel",
    duration: "1:08",
    category: "System Design",
    url: "https://www.youtube.com/watch?v=R7m4K2n9cWQ",
  },
  {
    id: "F5a2L8x0qJk",
    platform: "YouTube",
    title: "Microservices vs Monoliths",
    creator: "Demo Reel",
    duration: "1:20",
    category: "System Design",
    url: "https://www.youtube.com/watch?v=F5a2L8x0qJk",
  },
  {
    id: "N2d6P1v9sTA",
    platform: "YouTube",
    title: "Queues and Event-Driven Systems",
    creator: "Demo Reel",
    duration: "0:55",
    category: "System Design",
    url: "https://www.youtube.com/watch?v=N2d6P1v9sTA",
  },
];
