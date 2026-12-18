"use client";

import { site } from "@/data/site";
import { FormEvent, KeyboardEvent, ReactNode, createContext, useContext, useEffect, useEffectEvent, useRef, useState } from "react";

import { FormattedMessage } from "./orb-message-content";
import { streamOrbAnswer } from "./orb-chat-stream";
import { OrbVoice, type OrbVoiceHandle, type OrbVoiceStatus } from "./orb-voice";
import { OrbIcon } from "./orb-voice-art";
import launcherStyles from "./orb-launcher.module.css";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  time: string;
  retry?: boolean;
  status?: "thinking" | "streaming" | "error" | "stopped";
};
type ChatPhase = "idle" | "thinking" | "streaming" | "completed" | "error" | "stopped";
const STARTERS = [
  "When should I use Redis?",
  "How does load balancing work?",
  "How do I approach a system design interview?",
];
const MAX_LENGTH = 1_200;
const welcome: Message = {
  id: "orb-welcome",
  role: "assistant",
  content: "Hi, I’m ORB — your engineering mentor. Ask me about system design, architecture, or the technologies you’re learning.",
  time: "Now",
};

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

type PromptOptions = { prompt?: string; voice: boolean };

const OrbPromptContext = createContext<{
  open: (opener: HTMLButtonElement, options: PromptOptions) => void;
  loading: boolean;
} | null>(null);

export function OrbPrompt({ prompt, voice = false, className, children }: {
  prompt?: string;
  voice?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const trigger = useContext(OrbPromptContext);
  return <button type="button" className={className} aria-haspopup="dialog" aria-controls="orb-chat-panel"
    disabled={voice && trigger?.loading}
    onClick={event => trigger?.open(event.currentTarget, { prompt, voice })}>{children}</button>;
}

const launcherPrompts = [
  "Ask ORB",
  "Untangle a tricky question",
  "Learn system design",
  "Explore a trade-off",
  "Practice an interview",
];

function HomepageLauncherPrompt() {
  const [index, setIndex] = useState(0);
  return <span className={launcherStyles.prompt} aria-hidden="true"
    onAnimationIteration={() => setIndex(current => (current + 1) % launcherPrompts.length)}>
    <span className={launcherStyles.label}>{launcherPrompts[index]}<kbd>⌘J</kbd></span>
  </span>;
}

export function HomeChatbot({ homepage = false, children }: {
  homepage?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([welcome]);
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState<ChatPhase>("idle");
  const [mode, setMode] = useState<"preview" | "ai" | null>(null);
  const [error, setError] = useState("");
  const [voiceMode, setVoiceMode] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<OrbVoiceStatus>("idle");
  const [voiceLoading, setVoiceLoading] = useState(false);
  const voiceRef = useRef<OrbVoiceHandle>(null);
  const requestInFlight = useRef(false);
  const controllerRef = useRef<AbortController | null>(null);
  const cancelRequested = useRef(false);
  const panelRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const inlineTriggerRef = useRef<HTMLButtonElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const shouldAutoScroll = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const busy = loading || voiceLoading;

  useEffect(() => {
    if (!open || minimized) return;
    const frame = requestAnimationFrame(() => {
      if (scrollRef.current && shouldAutoScroll.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [messages, loading, open, minimized]);

  useEffect(() => {
    if (open && !minimized) inputRef.current?.focus({ preventScroll: true });
  }, [open, minimized]);

  useEffect(() => {
    if (voiceMode && !minimized) panelRef.current?.focus({ preventScroll: true });
  }, [voiceMode, minimized]);

  useEffect(() => {
    const viewport = window.visualViewport;
    const panel = panelRef.current;
    if (!open || minimized || !panel || !viewport) return;
    // Some mobile keyboards resize only the visual viewport.
    function updateBounds() {
      if (!viewport || !panel) return;
      const keyboardVisible = viewport.scale === 1 && window.innerHeight - viewport.height > 1;
      panel.toggleAttribute("data-compact-keyboard", keyboardVisible && viewport.height < 400);
      panel.style.setProperty("--orb-viewport-height", keyboardVisible ? `${viewport.height}px` : "");
      panel.style.setProperty("--orb-viewport-top", keyboardVisible ? `${viewport.offsetTop}px` : "");
      const bottom = window.innerHeight - viewport.height - viewport.offsetTop;
      panel.style.setProperty("--orb-bottom-inset", keyboardVisible ? `${Math.max(0, bottom)}px` : "");
    }
    updateBounds();
    viewport.addEventListener("resize", updateBounds);
    viewport.addEventListener("scroll", updateBounds);
    return () => {
      viewport.removeEventListener("resize", updateBounds);
      viewport.removeEventListener("scroll", updateBounds);
    };
  }, [open, minimized]);

  function closeChat() {
    setVoiceMode(false);
    stopGeneration();
    setOpen(false);
    setMinimized(false);
    window.requestAnimationFrame(() => (openerRef.current ?? launcherRef.current)?.focus({ preventScroll: true }));
  }

  function toggleChat() {
    if (open && !minimized) { closeChat(); return; }
    if (!minimized && children) setDraft("");
    openerRef.current = launcherRef.current;
    setOpen(true);
    setMinimized(false);
  }

  function enterVoiceMode() {
    if (busy || requestInFlight.current) return;
    setVoiceStatus("idle");
    setVoiceMode(true);
  }

  function returnToTextChat() {
    setVoiceMode(false);
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }

  function addVoiceTurn(question: string, answer: string, status?: "error" | "stopped") {
    const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const userMessage: Message = { id: makeId(), role: "user", content: question, time };
    const assistantMessage: Message = { id: makeId(), role: "assistant", content: answer, time, status, retry: status === "error" };
    setMessages(current => [...current, userMessage, assistantMessage]);
    setPhase(status ?? "completed");
    setError(status === "error" ? answer : "");
  }

  async function getAnswer(history: Message[], userMessage: Message) {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setLoading(true);
    setPhase("thinking");
    setError("");
    const controller = new AbortController();
    controllerRef.current = controller;
    cancelRequested.current = false;
    const assistantId = makeId();
    setMessages((current) => [...current, { id: assistantId, role: "assistant", content: "", time: "", status: "thinking" }]);
    const timeout = window.setTimeout(() => controller.abort(new DOMException("Request timed out", "TimeoutError")), 30_000);
    try {
      const messages = [...history, userMessage].filter(message => !message.retry);
      await streamOrbAnswer({ messages, signal: controller.signal, onMode: setMode, onDelta: text => {
        setPhase("streaming");
        setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, status: "streaming", content: message.content + text } : message));
      } });
      const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, status: undefined, time } : message));
      setDraft((current) => current === userMessage.content ? "" : current);
      setPhase("completed");
    } catch (cause) {
      if (cancelRequested.current) {
        setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, status: "stopped", content: message.content || "Generation stopped." } : message));
        setPhase("stopped");
        return;
      }
      const detail = controller.signal.aborted || cause instanceof Error && (cause.name === "AbortError" || cause.name === "TimeoutError")
        ? "That took longer than expected. Check your connection and retry."
        : cause instanceof Error ? cause.message : "Something went wrong. Please try again.";
      setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, content: message.content || detail, time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }), status: "error", retry: true } : message));
      setDraft(userMessage.content);
      setPhase("error");
      setError(detail);
    } finally {
      window.clearTimeout(timeout);
      if (controllerRef.current === controller) controllerRef.current = null;
      requestInFlight.current = false;
      setLoading(false);
    }
  }

  function stopGeneration() {
    if (!controllerRef.current) return;
    cancelRequested.current = true;
    controllerRef.current.abort();
  }

  function sendMessage(value: string) {
    const content = value.trim();
    if (!content || content.length > MAX_LENGTH || busy || requestInFlight.current) return;
    shouldAutoScroll.current = true;
    const userMessage: Message = { id: makeId(), role: "user", content, time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) };
    setMessages((current) => [...current, userMessage]);
    setDraft("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    void getAnswer(messages, userMessage);
  }

  function retry() {
    if (busy || requestInFlight.current) return;
    const retryIndex = messages.findLastIndex((message) => message.retry || message.status === "error");
    if (retryIndex < 0) return;
    const lastUser = messages.slice(0, retryIndex).findLast((message) => message.role === "user");
    if (!lastUser) return;
    const history = messages.slice(0, retryIndex).filter((message) => message.id !== lastUser.id);
    setMessages((current) => current.filter((message) => message.id !== messages[retryIndex].id));
    void getAnswer(history, lastUser);
  }

  function clearConversation() {
    if (busy) return;
    voiceRef.current?.clearConversation();
    setMessages([{ ...welcome, id: makeId() }]);
    setDraft("");
    setError("");
    setMode(null);
    setPhase("idle");
    inputRef.current?.focus({ preventScroll: true });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendMessage(draft);
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      sendMessage(draft);
    }
  }

  function onPanelKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab") return;
    const panel = event.currentTarget;
    const controls = Array.from(panel.querySelectorAll<HTMLElement>("button:enabled, textarea:enabled, a[href]"))
      .filter(control => control.getClientRects().length > 0);
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && (event.target === first || event.target === panel)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && event.target === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  const disconnectChat = useEffectEvent(() => {
    controllerRef.current?.abort();
  });

  useEffect(() => () => disconnectChat(), []);

  const onGlobalKeyDown = useEffectEvent((event: globalThis.KeyboardEvent) => {
    if (event.defaultPrevented || document.querySelector("dialog[open]")) return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "j") {
      event.preventDefault();
      toggleChat();
    } else if (event.key === "Escape" && open && !minimized) {
      closeChat();
    }
  });

  useEffect(() => {
    const handleKey = (event: globalThis.KeyboardEvent) => onGlobalKeyDown(event);
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  const lastMessage = messages.at(-1);
  const showSuggestions = messages.length === 1 || (lastMessage?.role === "assistant" && !lastMessage.retry && lastMessage.status !== "thinking" && lastMessage.status !== "streaming" && !loading);

  return <>
    {children && <OrbPromptContext.Provider value={{ loading: busy, open: (opener, { prompt, voice }) => {
      openerRef.current = opener;
      setOpen(true);
      setMinimized(false);
      if (voice) {
        if (!voiceMode) enterVoiceMode();
        else requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));
        return;
      }
      if (voiceMode) setVoiceMode(false);
      if (prompt !== undefined) setDraft(prompt);
      requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    } }}>{children}</OrbPromptContext.Provider>}
    <>
      {homepage && <button ref={inlineTriggerRef} className="orb-showcase-trigger" type="button"
        onClick={() => {
          openerRef.current = inlineTriggerRef.current;
          setOpen(true);
          setMinimized(false);
        }}
        aria-controls="orb-chat-panel" aria-expanded={open && !minimized}>
        See ORB in action <span aria-hidden="true">→</span>
      </button>}
      <button ref={launcherRef} className={`orb-chat-launcher ${open && !minimized ? "is-open" : homepage ? launcherStyles.home : ""}`} type="button" onClick={toggleChat}
        aria-label={open && !minimized ? "Close ORB chat" : "Open ORB chat"} aria-expanded={open && !minimized} aria-controls="orb-chat-panel">
        {open && !minimized ? <span className="orb-launcher-close" aria-hidden="true">×</span> : <>
          <i aria-hidden="true" />
          {homepage ? <HomepageLauncherPrompt/> : <><span>Ask ORB</span><kbd>⌘J</kbd><b className="orb-launcher-pulse" aria-hidden="true"/></>}
        </>}
      </button>
    </>
    {open && <>
      {!minimized && <button className="orb-chat-dismiss" type="button" aria-label="Close ORB chat" tabIndex={-1} onClick={closeChat} />}
      <section id="orb-chat-panel" ref={panelRef} tabIndex={-1} className={`orb-chat-panel${voiceMode ? " orb-voice-panel" : ""}${minimized ? " is-minimized" : ""}${expanded ? " is-expanded" : ""}`} role="dialog" aria-label={voiceMode ? "ORB voice session" : "Chat with ORB"} aria-hidden={minimized} aria-modal={!minimized} onKeyDown={onPanelKeyDown}>
        <header className="orb-panel-header">
          <div className="orb-header-identity"><i aria-hidden="true" /><div><strong>ORB</strong><span><b/>Your engineering mentor</span></div></div>
          <div className="orb-header-actions">
            <button type="button" aria-label="Clear conversation" title="Clear conversation" onClick={clearConversation} disabled={busy}>{voiceMode ? <OrbIcon name="reset"/> : "↺"}</button>
            <button type="button" aria-label={expanded ? "Restore chat size" : "Expand chat"} title={expanded ? "Restore size" : "Expand"} onClick={() => setExpanded((value) => !value)}>{voiceMode ? <OrbIcon name={expanded ? "restore" : "expand"}/> : expanded ? "↙" : "⤢"}</button>
            <button type="button" aria-label="Minimize chat" title="Minimize" onClick={() => { setMinimized(true); requestAnimationFrame(() => launcherRef.current?.focus()); }}>{voiceMode ? <OrbIcon name="minimize"/> : "−"}</button>
            <button type="button" aria-label="Close chat" title="Close" onClick={closeChat}>{voiceMode ? <OrbIcon name="close"/> : "×"}</button>
          </div>
        </header>
        <div className="orb-panel-context"><span>{voiceMode ? <OrbIcon name="audio"/> : "⌁"}</span> {site.name.toUpperCase()} ENGINEERING GUIDE <i>•</i> {voiceMode ? `VOICE ${voiceStatus.toUpperCase()}` : phase === "thinking" ? "THINKING" : phase === "streaming" ? "STREAMING" : phase === "error" ? "RETRY AVAILABLE" : mode === "ai" ? "AI READY" : "PREVIEW MODE"}</div>
        {voiceMode ? <OrbVoice ref={voiceRef}
          history={messages.filter((message) => !message.retry)}
          onTurn={addVoiceTurn} onInterruptedTurn={addVoiceTurn}
          onStatusChange={setVoiceStatus} onPendingChange={setVoiceLoading} onAnswerMode={setMode}
          onReturnToChat={returnToTextChat} /> : <>
        <div className="orb-panel-messages" ref={scrollRef} onScroll={(event) => { const node = event.currentTarget; shouldAutoScroll.current = node.scrollHeight - node.scrollTop - node.clientHeight < 88; }} aria-live="off" aria-relevant="additions text">
          <div className="orb-sr-only" role="status" aria-live="polite" aria-atomic="true">{phase === "thinking" ? "ORB is thinking" : phase === "streaming" ? "ORB is responding" : phase === "completed" ? "ORB response complete" : phase === "error" ? "Response failed. Retry is available." : ""}</div>
          {messages.map((message) => message.status === "thinking" ? <div key={message.id} className="orb-message-row assistant orb-thinking-row">
            <i className="orb-message-avatar is-thinking" aria-hidden="true" /><div className="orb-message-wrap"><div className="orb-typing" aria-label="ORB is thinking"><span/><span/><span/></div><div className="orb-thinking">ORB is thinking…</div></div>
          </div> : <article key={message.id} className={`orb-message-row ${message.role}`}>
            {message.role === "assistant" && <i className={`orb-message-avatar${message.status === "streaming" ? " is-thinking" : ""}`} aria-hidden="true" />}
            <div className="orb-message-wrap"><div className={`orb-message-bubble ${message.role}${message.status === "error" ? " error" : ""}`}><FormattedMessage content={message.content}/>{message.status === "streaming" && <span className="orb-stream-cursor" aria-hidden="true"/>}</div><div className="orb-message-meta"><span>{message.role === "assistant" ? "ORB" : "YOU"}</span>{message.status === "streaming" && <span className="orb-live-label">LIVE</span>}<time>{message.time}</time></div>{message.retry && <button className="orb-retry" type="button" onClick={retry} disabled={loading}>↻ Retry response</button>}{message.status === "stopped" && <span className="orb-stopped-label">Generation stopped</span>}</div>
          </article>)}
          {showSuggestions && !loading && <div className="orb-suggestions"><span>{messages.length === 1 ? "TRY ASKING" : "KEEP EXPLORING"}</span>{(messages.length === 1 ? STARTERS : ["Show me a practical example", "What trade-offs should I consider?", "What can go wrong?"]).map((suggestion) => <button key={suggestion} type="button" onClick={() => sendMessage(suggestion)} disabled={loading}>{suggestion}<b>↗</b></button>)}</div>}
          {error && <p className="orb-error-live" role="status">Your last message is still here. You can retry it.</p>}
        </div>
        <form className="orb-composer" onSubmit={submit}>
          <label className="orb-composer-label" htmlFor="orb-message-input">Message ORB</label>
          <textarea id="orb-message-input" ref={inputRef} value={draft} maxLength={MAX_LENGTH} rows={1} placeholder="Ask about system design…" onChange={(event) => { setDraft(event.target.value); event.target.style.height = "auto"; event.target.style.height = `${Math.min(event.target.scrollHeight, 132)}px`; }} onKeyDown={onInputKeyDown} disabled={loading} />
          <div className="orb-composer-bottom"><span>{draft.length}/{MAX_LENGTH} <i>·</i> Enter to send · Shift + Enter for a new line</span><div className="orb-composer-controls">{loading && <button className="orb-stop-button" type="button" onClick={stopGeneration}><span>■</span> Stop</button>}<button className="orb-voice-open-button" type="button" aria-label="Open ORB Voice Mode" title="Voice mode" onClick={() => enterVoiceMode()} disabled={loading}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21m-4 0h8"/></svg></button><button type="submit" aria-label={loading ? "Response in progress" : "Send message"} disabled={!draft.trim() || loading}>{loading ? <i className="orb-send-spinner"/> : <span>↑</span>}</button></div></div>
        </form>
        </>}
        <footer className="orb-panel-footer"><span><i/> Private session</span><span>{voiceMode && <OrbIcon name="shield"/>}Answers may need verification</span></footer>
      </section>
    </>}
  </>;
}
