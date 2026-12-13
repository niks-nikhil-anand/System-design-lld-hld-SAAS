"use client";

import { site } from "@/data/site";
import { FormEvent, KeyboardEvent, ReactNode, createContext, useContext, useEffect, useEffectEvent, useRef, useState } from "react";

import { OrbIcon, OrbScene, VoiceWaveform } from "./orb-voice-art";
import launcherStyles from "./orb-launcher.module.css";
import "./orb-voice.css";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  time: string;
  retry?: boolean;
  status?: "thinking" | "streaming" | "error" | "stopped";
};
type ChatPhase = "idle" | "thinking" | "streaming" | "completed" | "error" | "stopped";
type VoiceState = "idle" | "connecting" | "listening" | "thinking" | "speaking";
type RecognitionResultLike = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEventLike = { resultIndex: number; results: ArrayLike<RecognitionResultLike> };
type RecognitionErrorLike = Event & { error: string };
type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: RecognitionErrorLike) => void) | null;
  onresult: ((event: RecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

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

function InlineMarkdown({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\((?:https?:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return <>{parts.map((part, index) => {
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/(?!\/)[^\s)]*)\)$/);
    if (link) return <a key={index} href={link[2]} target={link[2].startsWith("http") ? "_blank" : undefined} rel={link[2].startsWith("http") ? "noreferrer" : undefined}>{link[1]}</a>;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index}>{part.slice(1, -1)}</code>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    return <span key={index}>{part}</span>;
  })}</>;
}

function FormattedMessage({ content }: { content: string }) {
  const blocks = content.split(/(```[\s\S]*?```)/g);
  return <div className="orb-message-markdown">{blocks.map((block, index) => {
    if (block.startsWith("```") && block.endsWith("```")) {
      const code = block.slice(3, -3).replace(/^\w+\n/, "");
      return <pre key={index}><code>{code}</code></pre>;
    }
    const lines = block.split("\n");
    const output: ReactNode[] = [];
    for (let lineIndex = 0; lineIndex < lines.length;) {
      const line = lines[lineIndex];
      if (!line.trim()) { lineIndex += 1; continue; }
      const heading = line.match(/^(#{1,4})\s+(.+)$/);
      if (heading) {
        const HeadingTag = `h${heading[1].length + 1}` as "h2" | "h3" | "h4" | "h5";
        output.push(<HeadingTag key={`${index}-h-${lineIndex}`}><InlineMarkdown text={heading[2]}/></HeadingTag>);
        lineIndex += 1;
        continue;
      }
      if (/^\s*[-*+]\s+/.test(line)) {
        const items: string[] = [];
        while (lineIndex < lines.length && /^\s*[-*+]\s+/.test(lines[lineIndex])) items.push(lines[lineIndex++].replace(/^\s*[-*+]\s+/, ""));
        output.push(<ul key={`${index}-ul-${lineIndex}`}>{items.map((item, itemIndex) => <li key={itemIndex}><InlineMarkdown text={item}/></li>)}</ul>);
        continue;
      }
      if (/^\s*\d+\.\s+/.test(line)) {
        const items: string[] = [];
        while (lineIndex < lines.length && /^\s*\d+\.\s+/.test(lines[lineIndex])) items.push(lines[lineIndex++].replace(/^\s*\d+\.\s+/, ""));
        output.push(<ol key={`${index}-ol-${lineIndex}`}>{items.map((item, itemIndex) => <li key={itemIndex}><InlineMarkdown text={item}/></li>)}</ol>);
        continue;
      }
      const paragraph: string[] = [];
      while (lineIndex < lines.length && lines[lineIndex].trim() && !/^#{1,4}\s+/.test(lines[lineIndex]) && !/^\s*[-*+]\s+/.test(lines[lineIndex]) && !/^\s*\d+\.\s+/.test(lines[lineIndex])) paragraph.push(lines[lineIndex++]);
      output.push(<p key={`${index}-p-${lineIndex}`}>{paragraph.map((part, partIndex) => <span key={partIndex}>{partIndex > 0 && <br/>}<InlineMarkdown text={part}/></span>)}</p>);
    }
    return output;
  })}</div>;
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function spokenText(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, "Code sample omitted.")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/[*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function consumeEventStream(
  response: Response,
  onDelta: (text: string) => void,
  onMode: (mode: "preview" | "ai") => void,
) {
  if (!response.body) throw new Error("ORB couldn’t open a response stream. Please retry.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let currentEvent = "message";
  let dataLines: string[] = [];
  let sawDone = false;
  let sawText = false;

  function dispatch() {
    if (!dataLines.length) { currentEvent = "message"; return; }
    const payload = JSON.parse(dataLines.join("\n")) as { text?: string; mode?: "preview" | "ai"; message?: string };
    if (currentEvent === "meta" && (payload.mode === "preview" || payload.mode === "ai")) onMode(payload.mode);
    else if (currentEvent === "delta" && typeof payload.text === "string") { sawText = sawText || payload.text.length > 0; onDelta(payload.text); }
    else if (currentEvent === "done") sawDone = true;
    else if (currentEvent === "error") throw new Error(payload.message || "ORB couldn’t finish that response. Please retry.");
    currentEvent = "message";
    dataLines = [];
  }

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline !== -1) {
        const line = buffer.slice(0, newline).replace(/\r$/, "");
        buffer = buffer.slice(newline + 1);
        if (!line) dispatch();
        else if (!line.startsWith(":")) {
          const colon = line.indexOf(":");
          const field = colon < 0 ? line : line.slice(0, colon);
          const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
          if (field === "event") currentEvent = value;
          else if (field === "data") dataLines.push(value);
        }
        newline = buffer.indexOf("\n");
      }
    }
    buffer += decoder.decode();
    if (buffer.trim()) {
      const colon = buffer.indexOf(":");
      const field = colon < 0 ? buffer : buffer.slice(0, colon);
      const value = colon < 0 ? "" : buffer.slice(colon + 1).replace(/^ /, "");
      if (field === "event") currentEvent = value;
      else if (field === "data") dataLines.push(value);
    }
    dispatch();
    if (!sawDone || !sawText) throw new Error("The response stream ended early. Your question is ready to retry.");
  } catch (error) {
    await reader.cancel(error).catch(() => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
}

const OrbPromptContext = createContext<((prompt: string, opener: HTMLButtonElement) => void) | null>(null);

export function OrbPrompt({ prompt, children }: { prompt: string; children: ReactNode }) {
  const openPrompt = useContext(OrbPromptContext);
  return <button type="button" aria-haspopup="dialog" aria-controls="orb-chat-panel"
    onClick={event => openPrompt?.(prompt, event.currentTarget)}>{children}</button>;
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

export function HomeChatbot({ homepage = false, children }: { homepage?: boolean; children?: ReactNode }) {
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
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceSpokenText, setVoiceSpokenText] = useState("");
  const [voiceResponseText, setVoiceResponseText] = useState("");
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [voiceSessionActive, setVoiceSessionActive] = useState(false);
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
  const voiceModeRef = useRef(false);
  const voiceStateRef = useRef<VoiceState>("idle");
  const voiceActiveRef = useRef(false);
  const voiceMutedRef = useRef(false);
  const voiceRequestRef = useRef(false);
  const voiceSessionRef = useRef(0);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recognitionStartedRef = useRef(false);
  const restartRecognitionRef = useRef(false);
  const finalTranscriptRef = useRef("");
  const silenceTimerRef = useRef<number | null>(null);
  const connectTimerRef = useRef<number | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const meterFrameRef = useRef<number | null>(null);
  const lastMeterUpdateRef = useRef(0);
  const speechBufferRef = useRef("");
  const speechQueueRef = useRef<string[]>([]);
  const speechPlayingRef = useRef(false);
  const speechDoneRef = useRef(false);
  const suppressSpeechRef = useRef(false);
  const playbackGenerationRef = useRef(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const activeSpeechTextRef = useRef("");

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
    leaveVoiceMode();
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

  function setVoiceStateSafe(next: VoiceState) {
    voiceStateRef.current = next;
    setVoiceState(next);
  }

  function cleanupVoiceResources() {
    if (silenceTimerRef.current !== null) window.clearTimeout(silenceTimerRef.current);
    if (connectTimerRef.current !== null) window.clearTimeout(connectTimerRef.current);
    if (meterFrameRef.current !== null) window.cancelAnimationFrame(meterFrameRef.current);
    silenceTimerRef.current = null;
    connectTimerRef.current = null;
    meterFrameRef.current = null;
    restartRecognitionRef.current = false;
    recognitionStartedRef.current = false;
    finalTranscriptRef.current = "";
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    try { recognition?.abort(); } catch { /* Recognition may already be stopped. */ }
    micStreamRef.current?.getTracks().forEach((track) => track.stop());
    micStreamRef.current = null;
    analyserRef.current = null;
    const audioContext = audioContextRef.current;
    audioContextRef.current = null;
    if (audioContext && audioContext.state !== "closed") void audioContext.close().catch(() => undefined);
    speechQueueRef.current = [];
    speechBufferRef.current = "";
    speechPlayingRef.current = false;
    speechDoneRef.current = false;
    utteranceRef.current = null;
    activeSpeechTextRef.current = "";
    playbackGenerationRef.current += 1;
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    setVoiceLevel(0);
  }

  function stopVoiceSession() {
    voiceSessionRef.current += 1;
    voiceActiveRef.current = false;
    setVoiceSessionActive(false);
    if (voiceRequestRef.current && requestInFlight.current) stopGeneration();
    voiceRequestRef.current = false;
    cleanupVoiceResources();
    voiceMutedRef.current = false;
    setVoiceMuted(false);
    setVoiceStateSafe("idle");
  }

  function leaveVoiceMode() {
    stopVoiceSession();
    voiceModeRef.current = false;
    setVoiceMode(false);
    setVoiceError("");
  }

  function returnToTextChat() {
    leaveVoiceMode();
    setVoiceTranscript("");
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }

  function reportVoiceError(message: string) {
    voiceActiveRef.current = false;
    setVoiceSessionActive(false);
    cleanupVoiceResources();
    setVoiceError(message);
    setVoiceStateSafe("idle");
  }

  function startMicMeter(stream: MediaStream, sessionId: number) {
    const audioWindow = window as Window & { webkitAudioContext?: typeof AudioContext };
    const AudioContextConstructor = window.AudioContext || audioWindow.webkitAudioContext;
    if (!AudioContextConstructor) return;
    const context = new AudioContextConstructor({ latencyHint: "interactive" });
    audioContextRef.current = context;
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    analyserRef.current = analyser;
    const samples = new Uint8Array(analyser.fftSize);

    const sample = (time: number) => {
      if (sessionId !== voiceSessionRef.current || !voiceActiveRef.current) return;
      meterFrameRef.current = window.requestAnimationFrame(sample);
      if (voiceStateRef.current !== "listening" || voiceMutedRef.current || time - lastMeterUpdateRef.current < 65) return;
      lastMeterUpdateRef.current = time;
      analyser.getByteTimeDomainData(samples);
      let energy = 0;
      for (const sampleValue of samples) {
        const normalized = (sampleValue - 128) / 128;
        energy += normalized * normalized;
      }
      setVoiceLevel(Math.min(1, Math.sqrt(energy / samples.length) * 5.5));
    };
    meterFrameRef.current = window.requestAnimationFrame(sample);
    void context.resume().catch(() => undefined);
  }

  function startListening() {
    if (!voiceActiveRef.current || !recognitionRef.current) return;
    if (voiceMutedRef.current) { setVoiceStateSafe("idle"); return; }
    restartRecognitionRef.current = true;
    const track = micStreamRef.current?.getAudioTracks()[0];
    if (track) track.enabled = true;
    setVoiceError("");
    setVoiceStateSafe("connecting");
    if (recognitionStartedRef.current) return;
    try {
      recognitionRef.current.start();
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "InvalidStateError") return;
      reportVoiceError("ORB couldn’t restart speech recognition. Try starting the voice session again.");
      return;
    }
    if (connectTimerRef.current !== null) window.clearTimeout(connectTimerRef.current);
    connectTimerRef.current = window.setTimeout(() => {
      if (voiceStateRef.current === "connecting" && voiceActiveRef.current) reportVoiceError("Speech recognition did not reconnect. Check your microphone and retry.");
    }, 8_000);
  }

  function playNextSpeech() {
    if (!voiceActiveRef.current || voiceMutedRef.current || suppressSpeechRef.current || speechPlayingRef.current) return;
    const sentence = speechQueueRef.current.shift();
    if (!sentence) {
      if (speechDoneRef.current) startListening();
      else if (voiceStateRef.current === "speaking") setVoiceStateSafe("thinking");
      return;
    }
    if (typeof window === "undefined" || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") {
      setVoiceError("Speech playback is not available in this browser. You can continue in text chat.");
      speechDoneRef.current = true;
      startListening();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(sentence);
    const sessionId = voiceSessionRef.current;
    const generation = playbackGenerationRef.current;
    utterance.lang = document.documentElement.lang || "en-US";
    utterance.rate = 1;
    utterance.pitch = 1;
    utteranceRef.current = utterance;
    activeSpeechTextRef.current = sentence;
    utterance.onstart = () => {
      if (sessionId !== voiceSessionRef.current || generation !== playbackGenerationRef.current) return;
      speechPlayingRef.current = true;
      setVoiceLevel(0.46);
      setVoiceSpokenText((current) => current ? `${current} ${sentence}` : sentence);
      setVoiceStateSafe("speaking");
    };
    utterance.onboundary = (event) => {
      if (sessionId === voiceSessionRef.current && generation === playbackGenerationRef.current) {
        setVoiceLevel(0.68);
        if (event.name === "word" && typeof event.charIndex === "number") {
        }
      }
    };
    utterance.onend = () => {
      if (sessionId !== voiceSessionRef.current || generation !== playbackGenerationRef.current) return;
      speechPlayingRef.current = false;
      utteranceRef.current = null;
      setVoiceLevel(0);
      playNextSpeech();
    };
    utterance.onerror = (event) => {
      if (sessionId !== voiceSessionRef.current || generation !== playbackGenerationRef.current || event.error === "canceled" || event.error === "interrupted") return;
      speechPlayingRef.current = false;
      utteranceRef.current = null;
      setVoiceError("ORB couldn’t play this response aloud. You can keep listening or continue in text chat.");
      playNextSpeech();
    };
    try {
      speechPlayingRef.current = true;
      window.speechSynthesis.speak(utterance);
    } catch {
      speechPlayingRef.current = false;
      utteranceRef.current = null;
      setVoiceError("ORB couldn’t start speech playback. You can continue in text chat.");
      playNextSpeech();
    }
  }

  function queueSpeech(text: string) {
    if (!voiceActiveRef.current || suppressSpeechRef.current) return;
    speechBufferRef.current += text;
    let boundary = speechBufferRef.current.search(/[.!?](?=\s|$)|\n/);
    while (boundary >= 0) {
      const length = speechBufferRef.current[boundary] === "\n" ? boundary : boundary + 1;
      const sentence = spokenText(speechBufferRef.current.slice(0, length));
      speechBufferRef.current = speechBufferRef.current.slice(boundary + 1).trimStart();
      if (sentence) speechQueueRef.current.push(sentence);
      boundary = speechBufferRef.current.search(/[.!?](?=\s|$)|\n/);
    }
    playNextSpeech();
  }

  function finishVoiceResponse() {
    if (!voiceActiveRef.current) return;
    speechDoneRef.current = true;
    if (suppressSpeechRef.current) {
      startListening();
      return;
    }
    const lastSentence = spokenText(speechBufferRef.current);
    speechBufferRef.current = "";
    if (lastSentence) speechQueueRef.current.push(lastSentence);
    playNextSpeech();
  }

  function stopSpeaking() {
    suppressSpeechRef.current = true;
    speechQueueRef.current = [];
    speechBufferRef.current = "";
    speechPlayingRef.current = false;
    playbackGenerationRef.current += 1;
    utteranceRef.current = null;
    window.speechSynthesis?.cancel();
    setVoiceLevel(0);
    if (speechDoneRef.current) startListening();
    else setVoiceStateSafe("thinking");
  }

  function toggleVoiceMute() {
    if (!voiceActiveRef.current) return;
    const nextMuted = !voiceMutedRef.current;
    voiceMutedRef.current = nextMuted;
    setVoiceMuted(nextMuted);
    const track = micStreamRef.current?.getAudioTracks()[0];
    if (track) track.enabled = !nextMuted && voiceStateRef.current === "listening";
    if (nextMuted) {
      restartRecognitionRef.current = false;
      try { recognitionRef.current?.abort(); } catch { /* Recognition may already be stopped. */ }
      recognitionStartedRef.current = false;
      setVoiceLevel(0);
      if (voiceStateRef.current === "listening" || voiceStateRef.current === "connecting") setVoiceStateSafe("idle");
    } else if (voiceActiveRef.current && voiceStateRef.current === "idle" && !requestInFlight.current) startListening();
  }

  async function startVoiceSession() {
    if (voiceActiveRef.current || !voiceModeRef.current) return;
    const browserWindow = window as Window & { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor };
    const Recognition = browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError("Speech recognition isn’t supported in this browser. Return to text chat or try a supported browser.");
      setVoiceStateSafe("idle");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError("Microphone access isn’t available here. Use a secure page and check your browser settings.");
      setVoiceStateSafe("idle");
      return;
    }
    voiceSessionRef.current += 1;
    const sessionId = voiceSessionRef.current;
    setVoiceError("");
    setVoiceTranscript("");
    setVoiceSpokenText("");
    setVoiceResponseText("");
    setVoiceStateSafe("connecting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
      if (sessionId !== voiceSessionRef.current || !voiceModeRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      micStreamRef.current = stream;
      startMicMeter(stream, sessionId);
      const recognition = new Recognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = document.documentElement.lang || "en-US";
      recognition.onstart = () => {
        if (sessionId !== voiceSessionRef.current || !voiceActiveRef.current) return;
        recognitionStartedRef.current = true;
        restartRecognitionRef.current = true;
        if (connectTimerRef.current !== null) window.clearTimeout(connectTimerRef.current);
        connectTimerRef.current = null;
        setVoiceError("");
        setVoiceStateSafe("listening");
      };
      recognition.onresult = (event) => {
        if (sessionId !== voiceSessionRef.current || !voiceActiveRef.current || voiceMutedRef.current) return;
        let interim = "";
        let receivedFinal = false;
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index];
          const transcript = result[0]?.transcript || "";
          if (result.isFinal) { finalTranscriptRef.current += transcript; receivedFinal = true; }
          else interim += transcript;
        }
        setVoiceTranscript(`${finalTranscriptRef.current}${interim ? ` ${interim}` : ""}`.trim());
        if (silenceTimerRef.current !== null) window.clearTimeout(silenceTimerRef.current);
        if (receivedFinal && finalTranscriptRef.current.trim()) {
          restartRecognitionRef.current = false;
          try { recognition.stop(); } catch { /* Recognition may already be ending. */ }
          silenceTimerRef.current = window.setTimeout(() => {
            const content = finalTranscriptRef.current.trim();
            finalTranscriptRef.current = "";
            silenceTimerRef.current = null;
            if (content && sessionId === voiceSessionRef.current && voiceActiveRef.current) submitVoiceQuestion(content);
          }, 650);
        } else if (interim) {
          restartRecognitionRef.current = true;
        }
      };
      recognition.onerror = (event) => {
        if (sessionId !== voiceSessionRef.current || !voiceActiveRef.current || event.error === "aborted" || event.error === "no-speech") return;
        const message = event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "Microphone permission was denied. Allow access in your browser, then retry."
          : event.error === "audio-capture" ? "No microphone was found. Connect a microphone and retry."
          : event.error === "network" ? "Speech recognition lost its connection. Check your network and retry."
          : "Speech recognition stopped unexpectedly. Retry the voice session.";
        reportVoiceError(message);
      };
      recognition.onend = () => {
        if (sessionId !== voiceSessionRef.current) return;
        recognitionStartedRef.current = false;
        if (restartRecognitionRef.current && voiceActiveRef.current && !voiceMutedRef.current && (voiceStateRef.current === "connecting" || voiceStateRef.current === "listening")) {
          window.setTimeout(() => { if (sessionId === voiceSessionRef.current) startListening(); }, 140);
        }
      };
      recognitionRef.current = recognition;
      voiceActiveRef.current = true;
      setVoiceSessionActive(true);
      voiceMutedRef.current = false;
      setVoiceMuted(false);
      restartRecognitionRef.current = true;
      recognition.start();
      connectTimerRef.current = window.setTimeout(() => {
        if (sessionId === voiceSessionRef.current && voiceActiveRef.current && voiceStateRef.current === "connecting") reportVoiceError("Speech recognition didn’t connect. Check your microphone and retry.");
      }, 8_000);
    } catch (cause) {
      if (sessionId !== voiceSessionRef.current) return;
      const permissionError = cause instanceof DOMException && cause.name === "NotAllowedError";
      reportVoiceError(permissionError ? "Microphone permission is needed. Allow access in your browser, then retry." : "ORB couldn’t access the microphone. Check that it’s connected and try again.");
    }
  }

  function enterVoiceMode() {
    if (loading) return;
    voiceModeRef.current = true;
    setVoiceMode(true);
    setVoiceError("");
    setVoiceTranscript("");
    void startVoiceSession();
  }

  function retryVoiceSession() {
    if (voiceActiveRef.current) stopVoiceSession();
    setVoiceError("");
    void startVoiceSession();
  }

  function endVoiceSession() {
    stopVoiceSession();
    setVoiceTranscript("");
  }

  function currentVoiceLabel() {
    if (voiceError) return "Voice unavailable";
    if (voiceMuted && voiceState === "idle") return "Microphone muted";
    switch (voiceState) {
      case "connecting": return "Connecting...";
      case "listening": return "Listening...";
      case "thinking": return "Thinking...";
      case "speaking": return "Speaking...";
      default: return "Ready to listen";
    }
  }

  function submitVoiceQuestion(content: string) {
    if (requestInFlight.current || !content.trim()) return;
    shouldAutoScroll.current = true;
    voiceRequestRef.current = true;
    voiceMutedRef.current = false;
    setVoiceMuted(false);
    const track = micStreamRef.current?.getAudioTracks()[0];
    if (track) track.enabled = false;
    speechBufferRef.current = "";
    speechQueueRef.current = [];
    speechDoneRef.current = false;
    suppressSpeechRef.current = false;
    setVoiceTranscript(content.trim());
    setVoiceSpokenText("");
    setVoiceResponseText("");
    setVoiceStateSafe("thinking");
    const userMessage: Message = { id: makeId(), role: "user", content: content.trim(), time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) };
    setMessages((current) => [...current, userMessage]);
    void getAnswer(messages, userMessage);
  }

  async function getAnswer(history: Message[], userMessage: Message) {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setLoading(true);
    setPhase("thinking");
    setError("");
    const isVoiceRequest = voiceRequestRef.current && voiceActiveRef.current;
    if (isVoiceRequest) setVoiceStateSafe("thinking");
    const controller = new AbortController();
    controllerRef.current = controller;
    cancelRequested.current = false;
    const assistantId = makeId();
    setMessages((current) => [...current, { id: assistantId, role: "assistant", content: "", time: "", status: "thinking" }]);
    const timeout = window.setTimeout(() => controller.abort(new DOMException("Request timed out", "TimeoutError")), 30_000);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...history, userMessage].filter((message) => !message.retry).map(({ role, content }) => ({ role, content })).slice(-12) }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(typeof result?.error === "string" ? result.error : "ORB couldn’t respond just now.");
      }
      await consumeEventStream(response, (text) => {
        setPhase("streaming");
        if (isVoiceRequest) {
          queueSpeech(text);
          setVoiceResponseText((current) => current + text);
        }
        setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, status: "streaming", content: message.content + text } : message));
      }, setMode);
      if (isVoiceRequest && voiceActiveRef.current) finishVoiceResponse();
      const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, status: undefined, time } : message));
      if (!isVoiceRequest) setDraft((current) => current === userMessage.content ? "" : current);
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
      if (!isVoiceRequest) setDraft(userMessage.content);
      setPhase("error");
      setError(detail);
      if (isVoiceRequest && voiceActiveRef.current) {
        speechQueueRef.current = [];
        speechBufferRef.current = "";
        speechDoneRef.current = true;
        setVoiceError("ORB couldn’t finish that response. Retry it in the conversation or return to text chat.");
        setVoiceStateSafe("idle");
        if (micStreamRef.current) micStreamRef.current.getAudioTracks().forEach((track) => { track.enabled = true; });
      }
    } finally {
      window.clearTimeout(timeout);
      if (controllerRef.current === controller) controllerRef.current = null;
      requestInFlight.current = false;
      setLoading(false);
      if (isVoiceRequest) voiceRequestRef.current = false;
    }
  }

  function stopGeneration() {
    if (!controllerRef.current) return;
    cancelRequested.current = true;
    controllerRef.current.abort();
  }

  function sendMessage(value: string) {
    const content = value.trim();
    if (!content || content.length > MAX_LENGTH || loading || requestInFlight.current) return;
    shouldAutoScroll.current = true;
    const userMessage: Message = { id: makeId(), role: "user", content, time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) };
    setMessages((current) => [...current, userMessage]);
    setDraft("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    void getAnswer(messages, userMessage);
  }

  function retry() {
    if (loading || requestInFlight.current) return;
    const retryIndex = messages.findLastIndex((message) => message.retry || message.status === "error");
    if (retryIndex < 0) return;
    const lastUser = messages.slice(0, retryIndex).findLast((message) => message.role === "user");
    if (!lastUser) return;
    const history = messages.slice(0, retryIndex).filter((message) => message.id !== lastUser.id);
    setMessages((current) => current.filter((message) => message.id !== messages[retryIndex].id));
    void getAnswer(history, lastUser);
  }

  function clearConversation() {
    if (loading) return;
    setMessages([{ ...welcome, id: makeId(), time: "Now" }]);
    setDraft("");
    setVoiceTranscript("");
    setVoiceSpokenText("");
    setVoiceResponseText("");
    finalTranscriptRef.current = "";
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

  const disconnectChat = useEffectEvent(() => {
    leaveVoiceMode();
    controllerRef.current?.abort();
  });

  useEffect(() => () => disconnectChat(), []);

  const onGlobalKeyDown = useEffectEvent((event: globalThis.KeyboardEvent) => {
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

  const voiceStatus = voiceError ? "unavailable" : voiceMuted && voiceState === "idle" ? "muted" : voiceState;
  const voiceHelp = {
    idle: "Start listening to begin a voice session.",
    connecting: "Connecting to your microphone.",
    listening: "Speak naturally. I’m here to help.",
    thinking: "Give me a moment to think.",
    speaking: "I’m reading your answer aloud.",
    muted: "Unmute when you’re ready to speak.",
    unavailable: "",
  }[voiceStatus];
  const lastMessage = messages.at(-1);
  const showSuggestions = messages.length === 1 || (lastMessage?.role === "assistant" && !lastMessage.retry && lastMessage.status !== "thinking" && lastMessage.status !== "streaming" && !loading);

  return <>
    {children && <OrbPromptContext.Provider value={(prompt, opener) => {
      openerRef.current = opener;
      if (voiceMode) leaveVoiceMode();
      setDraft(prompt);
      setOpen(true);
      setMinimized(false);
      requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    }}>{children}</OrbPromptContext.Provider>}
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
      <section id="orb-chat-panel" ref={panelRef} tabIndex={-1} className={`orb-chat-panel${voiceMode ? " orb-voice-panel" : ""}${minimized ? " is-minimized" : ""}${expanded ? " is-expanded" : ""}`} role="dialog" aria-label={voiceMode ? "ORB voice session" : "Chat with ORB"} aria-hidden={minimized}>
        <header className="orb-panel-header">
          <div className="orb-header-identity"><i aria-hidden="true" /><div><strong>ORB</strong><span><b/>Your engineering mentor</span></div></div>
          <div className="orb-header-actions">
            <button type="button" aria-label="Clear conversation" title="Clear conversation" onClick={clearConversation} disabled={loading}>{voiceMode ? <OrbIcon name="reset"/> : "↺"}</button>
            <button type="button" aria-label={expanded ? "Restore chat size" : "Expand chat"} title={expanded ? "Restore size" : "Expand"} onClick={() => setExpanded((value) => !value)}>{voiceMode ? <OrbIcon name={expanded ? "restore" : "expand"}/> : expanded ? "↙" : "⤢"}</button>
            <button type="button" aria-label="Minimize chat" title="Minimize" onClick={() => { setMinimized(true); requestAnimationFrame(() => launcherRef.current?.focus()); }}>{voiceMode ? <OrbIcon name="minimize"/> : "−"}</button>
            <button type="button" aria-label="Close chat" title="Close" onClick={closeChat}>{voiceMode ? <OrbIcon name="close"/> : "×"}</button>
          </div>
        </header>
        <div className="orb-panel-context"><span>{voiceMode ? <OrbIcon name="audio"/> : "⌁"}</span> {site.name.toUpperCase()} ENGINEERING GUIDE <i>•</i> {voiceMode ? `VOICE ${voiceStatus.toUpperCase()}` : phase === "thinking" ? "THINKING" : phase === "streaming" ? "STREAMING" : phase === "error" ? "RETRY AVAILABLE" : mode === "ai" ? "AI READY" : "PREVIEW MODE"}</div>
        {voiceMode ? <div className="orb-voice-view" data-state={voiceStatus}>
          <div className="orb-voice-stage">
            <OrbScene/>
            <h2 className="orb-voice-heading" role="status">{currentVoiceLabel()}</h2>
            {voiceError ? <p className="orb-voice-help" role="alert">{voiceError}</p> : <p className="orb-voice-help">{voiceHelp}</p>}
            <VoiceWaveform level={voiceLevel} active={voiceState === "listening" || voiceState === "speaking"}/>
            <div className="orb-voice-caption" aria-live="polite">
              {voiceTranscript && <p><span>You</span>{voiceTranscript}</p>}
              {(voiceResponseText || voiceSpokenText) && <p><span>ORB</span>{voiceResponseText || voiceSpokenText}</p>}
            </div>
          </div>
          <div className="orb-voice-controls">
            {voiceError ? <button type="button" onClick={retryVoiceSession}><OrbIcon name="reset"/>Retry voice</button> :
              voiceSessionActive ? <button type="button" aria-label={voiceMuted ? "Unmute microphone" : "Mute microphone"} aria-pressed={voiceMuted} onClick={toggleVoiceMute}><OrbIcon name={voiceMuted ? "muted" : "mic"}/>{voiceMuted ? "Unmute" : "Mute"}</button> :
              voiceState === "idle" && <button type="button" onClick={retryVoiceSession}><OrbIcon name="mic"/>Start listening</button>}
            {voiceState === "speaking" && <button type="button" onClick={stopSpeaking}><OrbIcon name="stop"/>Stop speaking</button>}
            <button type="button" onClick={endVoiceSession} disabled={!voiceSessionActive && voiceState !== "connecting"}><OrbIcon name="stop"/>End session</button>
            <button type="button" onClick={returnToTextChat}><OrbIcon name="chat"/>Return to chat</button>
          </div>
        </div> : <>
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
          <div className="orb-composer-bottom"><span>{draft.length}/{MAX_LENGTH} <i>·</i> Enter to send · Shift + Enter for a new line</span><div className="orb-composer-controls">{loading && <button className="orb-stop-button" type="button" onClick={stopGeneration}><span>■</span> Stop</button>}<button className="orb-voice-open-button" type="button" aria-label="Open ORB Voice Mode" title="Voice mode" onClick={enterVoiceMode} disabled={loading}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21m-4 0h8"/></svg></button><button type="submit" aria-label={loading ? "Response in progress" : "Send message"} disabled={!draft.trim() || loading}>{loading ? <i className="orb-send-spinner"/> : <span>↑</span>}</button></div></div>
        </form>
        </>}
        <footer className="orb-panel-footer"><span><i/> Private session</span><span>{voiceMode && <OrbIcon name="shield"/>}Answers may need verification</span></footer>
      </section>
    </>}
  </>;
}
