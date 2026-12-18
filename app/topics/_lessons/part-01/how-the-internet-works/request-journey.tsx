"use client";

import { useEffect, useState } from "react";
import styles from "../../lesson.module.css";
import diagram from "./request-journey.module.css";
import ScenarioMenu, { type Scenario } from "./scenario-menu";
import scenarioMenu from "./scenario-menu.module.css";

type Protocol = "h2" | "h3";

const stations = ["Browser", "DNS resolver", "Internet routers", "Web server"] as const;

type Step = {
  name: string;
  title: string;
  explanation: string;
  trace: string;
  from: number;
  to: number;
};

function journey(scenario: Scenario, protocol: Protocol): Step[] {
  const host = scenario === "missing" ? "example.invalid" : "example.com";
  const lookup: Step = scenario === "cached" ? {
    name: "DNS", title: "Use the saved address",
    explanation: "The browser already has a fresh DNS answer for this name. It can skip calling a resolver and go straight to the address.",
    trace: "DNS cache hit → 192.0.2.10", from: 0, to: 0,
  } : {
    name: "DNS", title: "Ask where the site lives",
    explanation: "The browser needs an IP address. A DNS resolver checks its cache or asks other DNS servers until it finds the answer.",
    trace: `Browser → resolver · Address for ${host}?`, from: 0, to: 1,
  };

  const start: Step[] = [{
    name: "URL", title: "Read the address",
    explanation: "The browser reads the site name, the path, and the instruction to use a secure connection.",
    trace: `https://${host}/ · host ${host} · path /`, from: 0, to: 0,
  }, lookup];

  if (scenario === "missing") return [...start, {
    name: "DNS fails", title: "Stop at the lookup",
    explanation: "The resolver says the name does not exist. The browser has no address to contact, so the web server never receives a request.",
    trace: "Resolver → browser · NXDOMAIN (name does not exist)", from: 1, to: 0,
  }];

  return [...start, {
    name: "Route", title: "Find a path to the address",
    explanation: scenario === "cached"
      ? "With the saved address, your device can send packets to its gateway. Routers forward them toward the server one hop at a time."
      : "The resolver returns an IP address. Your device sends packets via its gateway, and routers forward them toward the server one hop at a time.",
    trace: "Destination 192.0.2.10 · forwarded hop by hop", from: 0, to: 2,
  }, {
    name: "Connect", title: protocol === "h2" ? "Open and secure a connection" : "Set up a secure QUIC connection",
    explanation: protocol === "h2"
      ? "TCP opens a reliable connection with a three-way handshake. TLS then checks the server certificate and sets up encryption."
      : "QUIC runs over UDP and uses TLS 1.3 as part of connection setup. QUIC itself handles lost data and provides reliable streams for HTTP/3.",
    trace: protocol === "h2" ? "TCP: SYN → SYN-ACK → ACK · then TLS" : "UDP → QUIC with TLS 1.3",
    from: 0, to: 3,
  }, {
    name: "Request", title: "Ask for the page",
    explanation: "The browser sends an encrypted HTTP request for the home page. A CDN or load balancer may receive it on the site's behalf.",
    trace: protocol === "h2" ? "HTTP/2 · GET /" : "HTTP/3 · GET /", from: 0, to: 3,
  }, {
    name: "Response", title: "Get an answer back",
    explanation: "The server sends a status, headers, and usually a body. Here it returns 200 OK and the HTML for the page.",
    trace: "Server → browser · 200 OK · text/html", from: 3, to: 0,
  }, {
    name: "Render", title: "Turn the answer into a page",
    explanation: "The browser reads the HTML, fetches resources such as CSS and images, then draws the finished page on your screen.",
    trace: "HTML → additional resources → layout and paint", from: 0, to: 0,
  }];
}

export default function RequestJourney() {
  const [scenario, setScenario] = useState<Scenario>("first");
  const [protocol, setProtocol] = useState<Protocol>("h2");
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const steps = journey(scenario, protocol);
  const lastIndex = steps.length - 1;
  const step = steps[index];
  const end = index === lastIndex;

  useEffect(() => {
    if (!playing || index >= lastIndex) return;
    const timer = window.setTimeout(() => {
      setIndex(index + 1);
      if (index + 1 === lastIndex) setPlaying(false);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [index, lastIndex, playing, protocol, scenario]);

  function goTo(next: number) {
    setPlaying(false);
    setIndex(next);
  }

  return <section id="request-journey" className={`${styles.simulator} ${scenarioMenu.simulator}`} aria-labelledby="journey-heading">
    <div className={styles.simHeader}>
      <div>
        <h2 id="journey-heading">Follow the request</h2>
        <p>Pick a scenario, then select a step or play the journey.</p>
      </div>
      <div className={`${styles.options} ${scenarioMenu.controls}`}>
        <ScenarioMenu value={scenario} onChange={value => {
          setScenario(value);
          goTo(0);
        }} />
        <label>Protocol
          <select value={protocol} onChange={event => {
            setProtocol(event.target.value as Protocol);
            goTo(index);
          }}>
            <option value="h2">HTTP/2 · TCP</option>
            <option value="h3">HTTP/3 · QUIC</option>
          </select>
        </label>
      </div>
    </div>

    <ol className={styles.steps} aria-label="Request steps">
      {steps.map((item, position) => <li key={item.name}>
        <button type="button" aria-current={position === index ? "step" : undefined} onClick={() => goTo(position)}>
          <span>{position + 1}</span>{item.name}
        </button>
      </li>)}
    </ol>

    <div className={diagram.network} aria-hidden="true">
      {stations.map((name, position) => <div key={name} className={diagram.station}
        data-endpoint={position === step.from ? "from" : position === step.to ? "to" : undefined}>
        <span className={diagram.node} />{name}
      </div>)}
      {step.name === "Render" && <div className={diagram.renderPreview}>
        <div className={diagram.previewAddress}>https://example.com/</div>
        <div className={diagram.previewPage}>
          <strong>Example Domain</strong>
          <span>A page for examples and documentation.</span>
        </div>
        <div className={diagram.previewStatus}>✓ Page rendered</div>
      </div>}
      {step.from !== step.to && <span key={`${scenario}-${index}`} className={diagram.packet}
        style={{ left: `${12.5 + step.to * 25}%`, "--packet-travel": `${(step.from - step.to) * 25}cqw` } as React.CSSProperties} />}
    </div>

    <div className={styles.stepDetail} aria-live="polite" aria-atomic="true">
      <p className={styles.label}>Step {index + 1} of {steps.length}</p>
      <h3>{step.title}</h3>
      <p>{step.explanation}</p>
      <code>{step.trace}</code>
    </div>

    <div className={styles.transport} aria-label="Playback controls">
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
