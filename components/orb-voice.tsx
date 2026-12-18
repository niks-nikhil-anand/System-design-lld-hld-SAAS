"use client";

import type { OrbLesson } from "@/data/orb-lessons";
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type Ref } from "react";
import { streamOrbAnswer, type OrbChatMessage } from "./orb-chat-stream";
import { OrbIcon, OrbScene, VoiceWaveform } from "./orb-voice-art";
import "./orb-voice.css";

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

export type OrbVoiceStatus = VoiceState | "muted" | "unavailable";
export type OrbVoiceHandle = { clearConversation: () => void };

type OrbVoiceProps = {
  ref?: Ref<OrbVoiceHandle>;
  className?: string;
  lesson?: OrbLesson;
  history?: readonly OrbChatMessage[];
  onTurn?: (question: string, answer: string) => void;
  onInterruptedTurn?: (question: string, answer: string, status: "error" | "stopped") => void;
  onReturnToChat: () => void;
  onStatusChange?: (status: OrbVoiceStatus) => void;
  onPendingChange?: (pending: boolean) => void;
  onAnswerMode?: (mode: "preview" | "ai") => void;
};

// Speech playback and the microphone belong to one active session at a time.
let currentVoice: { owner: symbol; stop: () => void } | null = null;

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

export function OrbVoice({
  ref, className, lesson, history = [], onTurn, onInterruptedTurn, onReturnToChat, onStatusChange, onPendingChange, onAnswerMode,
}: OrbVoiceProps) {
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceSpokenText, setVoiceSpokenText] = useState("");
  const [voiceResponseText, setVoiceResponseText] = useState("");
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [voiceSessionActive, setVoiceSessionActive] = useState(false);
  const owner = useRef(Symbol());
  const conversation = useRef(history);
  const request = useRef<AbortController | null>(null);
  const callbacks = useRef({ onTurn, onInterruptedTurn, onPendingChange, onAnswerMode });
  const voiceStateRef = useRef<VoiceState>("idle");
  const voiceActiveRef = useRef(false);
  const voiceMutedRef = useRef(false);
  const voiceSessionRef = useRef(0);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recognitionStartedRef = useRef(false);
  const restartRecognitionRef = useRef(false);
  const finalTranscriptRef = useRef("");
  const silenceTimerRef = useRef<number | null>(null);
  const connectTimerRef = useRef<number | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const meterFrameRef = useRef<number | null>(null);
  const lastMeterUpdateRef = useRef(0);
  const speechBufferRef = useRef("");
  const speechQueueRef = useRef<string[]>([]);
  const speechPlayingRef = useRef(false);
  const speechDoneRef = useRef(false);
  const suppressSpeechRef = useRef(false);
  const playbackGenerationRef = useRef(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    callbacks.current = { onTurn, onInterruptedTurn, onPendingChange, onAnswerMode };
  }, [onTurn, onInterruptedTurn, onPendingChange, onAnswerMode]);

  useImperativeHandle(ref, () => ({
    clearConversation() {
      conversation.current = [];
      finalTranscriptRef.current = "";
      setVoiceTranscript("");
      setVoiceSpokenText("");
      setVoiceResponseText("");
    },
  }), []);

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
    const audioContext = audioContextRef.current;
    audioContextRef.current = null;
    if (audioContext && audioContext.state !== "closed") void audioContext.close().catch(() => undefined);
    speechQueueRef.current = [];
    speechBufferRef.current = "";
    speechPlayingRef.current = false;
    speechDoneRef.current = false;
    utteranceRef.current = null;
    playbackGenerationRef.current += 1;
    if (currentVoice?.owner === owner.current) {
      currentVoice = null;
      window.speechSynthesis?.cancel();
    }
    setVoiceLevel(0);
  }

  function stopVoiceSession() {
    voiceSessionRef.current += 1;
    voiceActiveRef.current = false;
    setVoiceSessionActive(false);
    request.current?.abort();
    cleanupVoiceResources();
    voiceMutedRef.current = false;
    setVoiceMuted(false);
    setVoiceStateSafe("idle");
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
    utterance.onstart = () => {
      if (sessionId !== voiceSessionRef.current || generation !== playbackGenerationRef.current) return;
      speechPlayingRef.current = true;
      setVoiceLevel(0.46);
      setVoiceSpokenText((current) => current ? `${current} ${sentence}` : sentence);
      setVoiceStateSafe("speaking");
    };
    utterance.onboundary = () => {
      if (sessionId === voiceSessionRef.current && generation === playbackGenerationRef.current) setVoiceLevel(0.68);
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
    if (currentVoice?.owner === owner.current) window.speechSynthesis?.cancel();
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
    } else if (voiceActiveRef.current && voiceStateRef.current === "idle" && !request.current) startListening();
  }

  async function startVoiceSession() {
    if (voiceActiveRef.current || voiceStateRef.current === "connecting") return;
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
    if (currentVoice && currentVoice.owner !== owner.current) currentVoice.stop();
    currentVoice = { owner: owner.current, stop: stopVoiceSession };
    voiceSessionRef.current += 1;
    const sessionId = voiceSessionRef.current;
    setVoiceError("");
    setVoiceTranscript("");
    setVoiceSpokenText("");
    setVoiceResponseText("");
    setVoiceStateSafe("connecting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
      if (sessionId !== voiceSessionRef.current) {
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
            if (content && sessionId === voiceSessionRef.current && voiceActiveRef.current) void submitVoiceQuestion(content);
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

  function retryVoiceSession() {
    stopVoiceSession();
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

  async function submitVoiceQuestion(content: string) {
    if (request.current || !content.trim()) return;

    const controller = new AbortController();
    const sessionId = voiceSessionRef.current;
    const timeout = window.setTimeout(() => controller.abort(new DOMException("Request timed out", "TimeoutError")), 30_000);
    const text = content.trim();
    const question: OrbChatMessage = { role: "user", content: text };
    let answer = "";
    request.current = controller;
    callbacks.current.onPendingChange?.(true);

    voiceMutedRef.current = false;
    setVoiceMuted(false);
    micStreamRef.current?.getAudioTracks().forEach(track => { track.enabled = false; });
    speechBufferRef.current = "";
    speechQueueRef.current = [];
    speechDoneRef.current = false;
    suppressSpeechRef.current = false;
    setVoiceTranscript(text);
    setVoiceSpokenText("");
    setVoiceResponseText("");
    setVoiceStateSafe("thinking");

    function isCurrentSession() {
      return voiceActiveRef.current && sessionId === voiceSessionRef.current;
    }

    try {
      await streamOrbAnswer({
        lesson,
        messages: [...conversation.current, question],
        signal: controller.signal,
        onMode: mode => callbacks.current.onAnswerMode?.(mode),
        onDelta: delta => {
          if (controller.signal.aborted) return;
          answer += delta;
          if (isCurrentSession()) {
            queueSpeech(delta);
            setVoiceResponseText(answer);
          }
        },
      });
      if (controller.signal.aborted) throw controller.signal.reason;
      conversation.current = [...conversation.current, question, { role: "assistant", content: answer }];
      callbacks.current.onTurn?.(text, answer);
      if (isCurrentSession()) finishVoiceResponse();
    } catch (cause) {
      if (controller.signal.aborted && controller.signal.reason?.name !== "TimeoutError") {
        callbacks.current.onInterruptedTurn?.(text, answer || "Generation stopped.", "stopped");
        return;
      }
      const detail = controller.signal.aborted ? "That took longer than expected. Check your connection and retry."
        : cause instanceof Error ? cause.message : "Something went wrong. Please try again.";
      callbacks.current.onInterruptedTurn?.(text, answer || detail, "error");
      if (isCurrentSession()) reportVoiceError("ORB couldn’t finish that response. Retry voice or return to text chat.");
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        callbacks.current.onPendingChange?.(false);
      }
    }
  }

  const connectOnMount = useEffectEvent(() => { void startVoiceSession(); });
  const stopOnUnmount = useEffectEvent(() => stopVoiceSession());

  useEffect(() => {
    const frame = window.requestAnimationFrame(connectOnMount);
    return () => {
      window.cancelAnimationFrame(frame);
      stopOnUnmount();
    };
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
  useEffect(() => {
    onStatusChange?.(voiceStatus);
  }, [onStatusChange, voiceStatus]);

  return <div className={className ? `orb-voice-view ${className}` : "orb-voice-view"} data-state={voiceStatus}>
    <div className="orb-voice-stage">
      <OrbScene />
      <h2 className="orb-voice-heading" role="status">{currentVoiceLabel()}</h2>
      {voiceError ? <p className="orb-voice-help" role="alert">{voiceError}</p> : <p className="orb-voice-help">{voiceHelp}</p>}
      <VoiceWaveform level={voiceLevel} active={voiceState === "listening" || voiceState === "speaking"} />
      <div className="orb-voice-caption" aria-live="polite">
        {voiceTranscript && <p><span>You</span>{voiceTranscript}</p>}
        {(voiceResponseText || voiceSpokenText) && <p><span>ORB</span>{voiceResponseText || voiceSpokenText}</p>}
      </div>
    </div>
    <div className="orb-voice-controls">
      {voiceError ? <button type="button" onClick={retryVoiceSession}><OrbIcon name="reset" />Retry voice</button>
        : voiceSessionActive ? <button type="button" aria-label={voiceMuted ? "Unmute microphone" : "Mute microphone"}
          aria-pressed={voiceMuted} onClick={toggleVoiceMute}>
          <OrbIcon name={voiceMuted ? "muted" : "mic"} />{voiceMuted ? "Unmute" : "Mute"}
        </button>
          : voiceState === "idle" && <button type="button" onClick={retryVoiceSession}><OrbIcon name="mic" />Start listening</button>}
      {voiceState === "speaking" && <button type="button" onClick={stopSpeaking}><OrbIcon name="stop" />Stop speaking</button>}
      <button type="button" onClick={endVoiceSession} disabled={!voiceSessionActive && voiceState !== "connecting"}>
        <OrbIcon name="stop" />End session
      </button>
      <button type="button" onClick={onReturnToChat}><OrbIcon name="chat" />Return to chat</button>
    </div>
  </div>;
}
