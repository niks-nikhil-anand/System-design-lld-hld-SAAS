import type { InterviewQuestion } from "../../interview-questions";

export const questions = [
  {
    id: "request-path",
    difficulty: "Medium",
    mostAsked: true,
    prompt: "What happens when a user adds a book to their reading list?",
    answer: "The browser sends a POST with the book data and a session credential. The API identifies the user, checks access, validates the input, and writes the item. A 201 response can include the new ID. The browser uses it to show the saved item and clear the form.",
  },
  {
    id: "roles",
    difficulty: "Easy",
    mostAsked: true,
    prompt: "What is the difference between a client and a server?",
    answer: "The client starts an exchange by requesting something. The server receives the request and provides data or performs an operation. An API server can become a client itself when it asks a database or another service for help.",
  },
  {
    id: "stateless",
    difficulty: "Medium",
    mostAsked: true,
    prompt: "What does it mean for an API server to be stateless?",
    answer: "Any healthy instance can handle the next request without depending on private state left in another instance. A request can identify a session, and the instance can look up its shared session data. Durable application data can still live in a database.",
  },
  {
    id: "get-post",
    difficulty: "Easy",
    mostAsked: false,
    prompt: "When would you use GET versus POST?",
    answer: "Use GET to retrieve a resource without asking the server to change application state. Use POST for a submission or operation, such as creating a reading-list item. Two identical POSTs may create two records unless the API prevents duplicates.",
  },
  {
    id: "errors",
    difficulty: "Easy",
    mostAsked: false,
    prompt: "How does the client react to a missing item versus an unavailable service?",
    answer: "A 404 can show that the specific item is missing and offer a way back. A 503 can keep the current view, explain that the service is temporarily unavailable, and offer a retry if appropriate. A network timeout may give the client no HTTP status at all.",
  },
  {
    id: "server-validation",
    difficulty: "Medium",
    mostAsked: false,
    prompt: "Why validate a form again on the server?",
    answer: "Browser validation gives immediate feedback. Other clients or direct requests can bypass it, so the server still has to verify permissions, types, and business rules before it writes anything.",
  },
  {
    id: "retry-write",
    difficulty: "Hard",
    mostAsked: true,
    prompt: "A create request times out. How do you retry without creating duplicates?",
    answer: "The first attempt may already have committed. Reuse the same idempotency key on retry and make the server tie that key, request identity, and stored result to the write atomically. Return the original outcome when the same operation is received again.",
  },
  {
    id: "slow-dependency",
    difficulty: "Hard",
    mostAsked: false,
    prompt: "The API is slow even after you add instances. Where do you look next?",
    answer: "Identify which part of the request path is waiting. Check queue depth, database connection pools, slow queries, shared caches, and downstream latency. More API instances can increase contention at a shared bottleneck, so measure the saturated dependency before scaling again.",
  },
] as const satisfies readonly InterviewQuestion[];
