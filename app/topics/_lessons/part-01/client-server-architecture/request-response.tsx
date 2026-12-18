"use client";

import { useEffect, useState } from "react";
import styles from "../../lesson.module.css";
import local from "./request-response.module.css";

const scenarios = {
  list: "Load reading list",
  create: "Save a book",
  missing: "Look up a missing book",
  unavailable: "Service unavailable",
} as const;

type Scenario = keyof typeof scenarios;

type Exchange = {
  method: "GET" | "POST";
  path: string;
  requestBody?: string;
  status: string;
  headers?: string[];
  body: string;
  handling: string;
  storageAction: string;
  outcome: string;
  clientMessage: string;
};

const books = [
  { id: 1, title: "A Philosophy of Software Design" },
  { id: 2, title: "The Pragmatic Programmer" },
];

const sampleTitle = "Designing Data-Intensive Applications";

const examples: Record<Exclude<Scenario, "create">, Exchange> = {
  list: {
    method: "GET",
    path: "/api/reading-list",
    status: "200 OK",
    body: JSON.stringify({ items: books }),
    handling: "The server routes the GET request to the list handler. It reads two saved books from storage and encodes the records as JSON.",
    storageAction: "Read 2 books",
    outcome: "Two books loaded",
    clientMessage: "A Philosophy of Software Design and The Pragmatic Programmer are visible in the reading list.",
  },
  missing: {
    method: "GET",
    path: "/api/reading-list/items/999",
    status: "404 Not Found",
    body: JSON.stringify({ error: "Book not found" }),
    handling: "The route exists, but the lookup for book 999 finds no matching record. The server prepares a 404 response.",
    storageAction: "Look up #999",
    outcome: "Book not found",
    clientMessage: "The app shows that this book no longer exists and offers a way back to the list.",
  },
  unavailable: {
    method: "GET",
    path: "/api/reading-list",
    status: "503 Service Unavailable",
    headers: ["Retry-After: 30"],
    body: JSON.stringify({ error: "Reading list temporarily unavailable" }),
    handling: "The reading list service is temporarily unavailable. The server cannot complete the read and asks the client to wait before retrying.",
    storageAction: "Read unavailable",
    outcome: "Reading list temporarily unavailable",
    clientMessage: "The app keeps any books already on screen and waits before trying the read again.",
  },
};

function getExchange(scenario: Scenario, title: string): Exchange {
  if (scenario !== "create") return examples[scenario];

  const requestBody = JSON.stringify({ title });
  const trimmedTitle = title.trim();
  if (!trimmedTitle) return {
    method: "POST",
    path: "/api/reading-list/items",
    requestBody,
    status: "422 Unprocessable Content",
    body: JSON.stringify({ error: "Title is required" }),
    handling: "The server can parse the JSON, but the title fails validation. The handler returns an error before writing to storage.",
    storageAction: "No write",
    outcome: "Enter a book title",
    clientMessage: "The app displays the validation message and keeps the form open for a correction.",
  };

  return {
    method: "POST",
    path: "/api/reading-list/items",
    requestBody,
    status: "201 Created",
    headers: ["Location: /api/reading-list/items/3"],
    body: JSON.stringify({ id: 3, title: trimmedTitle }),
    handling: "The server validates the title, saves a new record, and returns the saved book with its assigned ID.",
    storageAction: "Save book #3",
    outcome: "Book saved",
    clientMessage: `“${trimmedTitle}” appears in the reading list.`,
  };
}

function formatMessages(exchange: Exchange) {
  const bodyLength = (body: string) => new TextEncoder().encode(body).length;
  const request = [
    `${exchange.method} ${exchange.path} HTTP/1.1`,
    "Host: example.com",
    "Accept: application/json",
    "Cookie: session=example-id",
  ];
  if (exchange.requestBody) request.push(
    "Content-Type: application/json",
    `Content-Length: ${bodyLength(exchange.requestBody)}`,
    "",
    exchange.requestBody,
  );

  const response = [
    `HTTP/1.1 ${exchange.status}`,
    "Content-Type: application/json",
    "Cache-Control: no-store",
    `Content-Length: ${bodyLength(exchange.body)}`,
    ...(exchange.headers ?? []),
    "",
    exchange.body,
  ];
  return { request: request.join("\n"), response: response.join("\n") };
}

export default function RequestResponse() {
  const [scenario, setScenario] = useState<Scenario>("list");
  const [title, setTitle] = useState(sampleTitle);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const exchange = getExchange(scenario, title);
  const messages = formatMessages(exchange);
  const steps = [
    {
      name: "Build",
      heading: "The client builds an HTTP request",
      detail: "The browser chooses a method and endpoint. A POST sends the form data as JSON, and a GET here asks for data without a request body.",
      direction: "idle",
    },
    {
      name: "Send",
      heading: "The request travels to the server",
      detail: `The browser sends ${exchange.method} ${exchange.path}. The server reads the method, path, headers, and any body to decide what to do.`,
      direction: "outbound",
    },
    {
      name: "Handle",
      heading: "The server handles the request",
      detail: exchange.handling,
      direction: "idle",
    },
    {
      name: "Reply",
      heading: "The server sends the HTTP response",
      detail: `The response travels back with ${exchange.status}. Its headers describe the response and the JSON body carries the result.`,
      direction: "inbound",
    },
    {
      name: "Update",
      heading: "The client updates what the reader sees",
      detail: "The browser code checks the status and reads the JSON, then updates the reading list or shows a message.",
      direction: "idle",
    },
  ] as const;
  const lastIndex = steps.length - 1;
  const step = steps[index];
  const end = index === lastIndex;
  const responseReady = index >= 3;

  useEffect(() => {
    if (!playing || index === lastIndex) return;
    const timer = window.setTimeout(() => {
      setIndex(index + 1);
      if (index + 1 === lastIndex) setPlaying(false);
    }, 3300);
    return () => window.clearTimeout(timer);
  }, [index, lastIndex, playing]);

  function goTo(next: number) {
    setPlaying(false);
    setIndex(next);
  }

  return <section id="request-journey" className={styles.simulator} aria-labelledby="exchange-title">
    <div className={styles.simHeader}>
      <div>
        <h2 id="exchange-title">Trace a client–server exchange</h2>
        <p>Pick a reading list action and see what crosses the network. Each run uses sample data.</p>
      </div>
      <div className={`${styles.options} ${local.inputs}`}>
        <label>Scenario
          <select value={scenario} onChange={event => {
            setScenario(event.target.value as Scenario);
            goTo(0);
          }}>
            {Object.entries(scenarios).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
        {scenario === "create" && <label>Book title
          <input value={title} placeholder="Type or clear the title" maxLength={80} onChange={event => {
            setTitle(event.target.value);
            goTo(0);
          }} />
        </label>}
      </div>
    </div>

    <ol className={styles.steps} aria-label="Exchange steps">
      {steps.map(({ name }, position) => <li key={name}>
        <button type="button" aria-current={position === index ? "step" : undefined} onClick={() => goTo(position)}>
          <span aria-hidden="true">{position + 1}</span>{name}
        </button>
      </li>)}
    </ol>

    <div className={local.flow} aria-hidden="true">
      <div className={local.endpoint} data-active={index !== 2}>
        <span className={styles.label}>Client</span>
        <strong>Browser</strong>
      </div>
      <div className={local.connection} data-direction={step.direction}>
        <strong>{responseReady ? exchange.status : exchange.method + " " + exchange.path}</strong>
        <span className={local.wire}>
          {step.direction !== "idle" && <i key={step.direction} />}
        </span>
        <span>{step.direction === "outbound" ? "Request to server" : step.direction === "inbound" ? "Response to client" : "HTTP exchange"}</span>
      </div>
      <div className={local.endpoint} data-active={index > 0 && !end}>
        <span className={styles.label}>Server</span>
        <strong>API</strong>
      </div>
      {index === 2 && <div className={local.storage}>
        <span className={styles.label}>Storage</span>
        <strong>{exchange.storageAction}</strong>
      </div>}
    </div>

    <div className={styles.stepDetail}>
      <div aria-live="polite" aria-atomic="true">
        <p className={styles.label}>Step {index + 1} of {steps.length}</p>
        <h3>{step.heading}</h3>
        <p>{step.detail}</p>
        {end && <div className={local.outcome} data-success={exchange.status.startsWith("2")}>
          <span className={styles.label}>Client view</span>
          <strong>{exchange.outcome}</strong>
          <p>{exchange.clientMessage}</p>
        </div>}
      </div>
      <div className={local.inspector}>
        <span className={styles.label} id="exchange-message-label">{responseReady ? "HTTP response" : "HTTP request"}</span>
        <pre aria-labelledby="exchange-message-label">{responseReady ? messages.response : messages.request}</pre>
      </div>
    </div>

    <div className={styles.transport} role="group" aria-label="Playback controls">
      <button type="button" disabled={index === 0} onClick={() => goTo(index - 1)}>← Back</button>
      <button type="button" className={styles.primary} onClick={() => {
        if (end) setIndex(0);
        setPlaying(!playing);
      }}>{playing ? "Pause" : end ? "Replay" : "Play"}</button>
      <button type="button" disabled={end} onClick={() => goTo(index + 1)}>Next →</button>
      <button type="button" onClick={() => goTo(0)}>Reset</button>
    </div>
  </section>;
}
