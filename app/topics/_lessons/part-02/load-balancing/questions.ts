import type { InterviewQuestion } from "../../interview-questions";

export const questions = [
  {
    id: "balancer-availability",
    prompt: "How would you make the load balancer itself highly available?",
    difficulty: "Medium",
    mostAsked: true,
    answer: "Use a managed balancer across availability zones or redundant balancer instances behind a health-checked failover address. Spread the backend pool too, keep capacity for a failure, and test that new connections still reach healthy backends if a balancer or zone goes down.",
  },
  {
    id: "layer-four-versus-seven",
    prompt: "When would you choose L4 over L7?",
    difficulty: "Easy",
    mostAsked: true,
    answer: "Choose L4 when each connection can be routed using transport information such as IP addresses and ports. It fits raw TCP or UDP and TLS passthrough. Choose L7 when routing depends on HTTP details such as the host, path, or headers.",
  },
  {
    id: "websocket-connections",
    prompt: "Design balancing for 1M concurrent WebSocket connections.",
    difficulty: "Hard",
    mostAsked: false,
    answer: "Estimate memory, file descriptors, and bandwidth per open connection. Spread capacity across zones and place new WebSockets on healthy servers with room, using least connections if durations vary. Drain during deploys, tune idle timeouts and heartbeats, and use jittered reconnects to avoid a surge after a failure.",
  },
] as const satisfies readonly InterviewQuestion[];
