export const questions = [
  {
    id: "url", difficulty: "Medium", mostAsked: true,
    prompt: "What happens after you type a URL and press Enter?",
    answer: "Start with the browser and its caches. Resolve the hostname, establish or reuse a secure connection, send an HTTP request, then explain how the browser uses the response and additional resources to render the page.",
  },
  {
    id: "dns", difficulty: "Easy", mostAsked: true,
    prompt: "Why do we need DNS when servers already have IP addresses?",
    answer: "DNS gives people and applications a stable name to use even when addresses change. A resolver can cache the answer for its TTL, reducing repeated lookups.",
  },
  {
    id: "transport", difficulty: "Medium", mostAsked: true,
    prompt: "How do TCP and UDP differ, and when would you choose each?",
    answer: "TCP provides a reliable, ordered byte stream. UDP sends individual datagrams without guarantees about delivery or order. Choose based on how much loss or delay the application can tolerate and what its protocol does above transport.",
  },
  {
    id: "tls", difficulty: "Easy", mostAsked: false,
    prompt: "What does HTTPS add to HTTP?",
    answer: "TLS encrypts the connection, protects messages against tampering, and lets the browser verify the server's identity using its certificate.",
  },
  {
    id: "failure", difficulty: "Hard", mostAsked: false,
    prompt: "A page loads slowly only for some users. How would you isolate the delay?",
    answer: "Compare DNS lookup, connection setup, TLS, time to first byte, transfer, and rendering across regions and networks. Separate first visits from repeat visits, then use browser timings and edge or origin traces to locate the slow phase.",
  },
  {
    id: "quic", difficulty: "Hard", mostAsked: false,
    prompt: "What changes when a site moves from HTTP/2 to HTTP/3?",
    answer: "HTTP/3 uses QUIC over UDP. QUIC integrates TLS and manages independent streams, so loss that blocks one stream need not block the delivery of unrelated stream data. Congestion still affects the whole connection.",
  },
  {
    id: "response", difficulty: "Easy", mostAsked: false,
    prompt: "What are the main pieces of an HTTP response?",
    answer: "A status code reports the outcome, headers provide metadata such as content type and cache policy, and a body carries the content when the response includes one.",
  },
] as const;
