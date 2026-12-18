import type { TopicReel } from "../../topic-reels";

export const watchVideo = {
  title: "Client Server Architecture | System Design Interview Basics",
  publisher: "ByteMonk",
  duration: "About 5 min",
  summary: "An overview of clients, servers, and how a request reaches the service that can answer it.",
  url: "https://www.youtube.com/watch?v=yioOQ4ItYuo",
};

export const reels = [
  {
    title: "HTTP Request Methods | GET vs POST",
    summary: "Two common request methods and what each one asks the server to do.",
    label: "HTTP methods · CodeWithTanveer",
    url: "https://www.youtube.com/shorts/Rx1KWm-JClE",
  },
  {
    title: "All HTTP status codes Explained!",
    summary: "What the main HTTP response categories tell the client.",
    label: "HTTP · Cloud Champ",
    url: "https://www.youtube.com/shorts/6DrerRVTDnQ",
  },
] satisfies readonly TopicReel[];
