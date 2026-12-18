"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { streamOrbAnswer } from "@/components/orb-chat-stream";
import { FormattedMessage } from "@/components/orb-message-content";
import { OrbVoice } from "@/components/orb-voice";
import { OrbIcon } from "@/components/orb-voice-art";
import { orbLessons, type OrbLesson } from "@/data/orb-lessons";
import styles from "./lesson-chat.module.css";

type Turn = {
  id: string;
  question: string;
  answer: string;
  status: "waiting" | "streaming" | "complete" | "stopped" | "error";
};

const maxLength = 1_200;
const questionsPerPage = 3;

export type LessonChatMode = "chat" | "voice";

function completedMessages(turns: readonly Turn[]) {
  return turns.filter(item => item.status === "complete").flatMap(item => [
    { role: "user" as const, content: item.question },
    { role: "assistant" as const, content: item.answer },
  ]);
}

export default function LessonChat({ dialogId, lessonId, mode, onModeChange, onClose }: {
  dialogId: string;
  lessonId: OrbLesson;
  mode: LessonChatMode | null;
  onModeChange: (mode: LessonChatMode) => void;
  onClose: () => void;
}) {
  const lesson = orbLessons[lessonId];
  const questionPool = lesson.starters;
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController | null>(null);
  const keepAtBottom = useRef(true);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [questionStart, setQuestionStart] = useState(0);
  const open = mode !== null;
  const last = turns.at(-1);
  const busy = last?.status === "waiting" || last?.status === "streaming";
  const showSuggestions = !last || last.status === "complete";
  const suggestedQuestions = Array.from({ length: Math.min(questionsPerPage, questionPool.length) },
    (_, offset) => questionPool[(questionStart + offset) % questionPool.length]);

  useEffect(() => {
    const panel = dialog.current;
    if (!open || !panel) return;

    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.showModal();
    const viewport = window.visualViewport;
    function updateViewport() {
      if (!panel || !viewport || viewport.scale !== 1) return;
      panel.style.setProperty("--lesson-chat-height", `${viewport.height}px`);
      panel.style.setProperty("--lesson-chat-top", `${viewport.offsetTop}px`);
      panel.toggleAttribute("data-compact", viewport.height < 420);
    }
    updateViewport();
    viewport?.addEventListener("resize", updateViewport);
    viewport?.addEventListener("scroll", updateViewport);
    return () => {
      viewport?.removeEventListener("resize", updateViewport);
      viewport?.removeEventListener("scroll", updateViewport);
      panel.style.removeProperty("--lesson-chat-height");
      panel.style.removeProperty("--lesson-chat-top");
      panel.removeAttribute("data-compact");
      document.body.style.overflow = overflow;
      if (panel.open) panel.close();
    };
  }, [open]);

  useEffect(() => {
    if (!mode) return;
    // Starting voice or opening the panel on touch should keep the keyboard out of the way.
    const focusTarget = mode === "voice" || matchMedia("(pointer: coarse)").matches
      ? closeButton.current : input.current;
    focusTarget?.focus({ preventScroll: true });
  }, [mode]);

  useEffect(() => {
    const field = input.current;
    if (mode !== "chat" || !field) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [draft, mode]);

  useEffect(() => {
    if (mode !== "chat" || !turns.length || !keepAtBottom.current) return;
    const frame = requestAnimationFrame(() => {
      if (history.current) history.current.scrollTop = history.current.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [turns, mode]);

  useEffect(() => () => {
    const pending = request.current;
    request.current = null;
    pending?.abort();
  }, []);

  function close() {
    request.current?.abort();
    onClose();
  }

  function openVoice() {
    request.current?.abort();
    onModeChange("voice");
  }

  function saveVoiceTurn(question: string, answer: string) {
    const turn: Turn = { id: crypto.randomUUID(), question, answer, status: "complete" };
    keepAtBottom.current = true;
    setTurns(items => [...items, turn]);
  }

  function moreQuestions() {
    setQuestionStart(start => (start + questionsPerPage) % questionPool.length);
  }

  async function ask(question: string, retry?: Turn) {
    const content = question.trim();
    if (!content || content.length > maxLength || request.current) return;

    const controller = new AbortController();
    request.current = controller;
    const turn: Turn = { id: retry?.id ?? crypto.randomUUID(), question: content, answer: "", status: "waiting" };
    const previous = retry ? turns.slice(0, -1) : turns;
    const messages = completedMessages(previous);
    keepAtBottom.current = true;
    setTurns([...previous, turn]);
    if (!retry) setDraft("");
    const timer = window.setTimeout(() => controller.abort(new DOMException("Request timed out", "TimeoutError")), 30_000);

    function update(change: (current: Turn) => Turn) {
      if (request.current === controller) {
        setTurns(items => items.map(item => item.id === turn.id ? change(item) : item));
      }
    }

    try {
      await streamOrbAnswer({
        lesson: lessonId,
        messages: [...messages, { role: "user", content }],
        signal: controller.signal,
        onDelta: text => update(item => ({ ...item, answer: item.answer + text, status: "streaming" })),
      });
      update(item => ({ ...item, status: "complete" }));
    } catch (error) {
      if (controller.signal.aborted && controller.signal.reason?.name !== "TimeoutError") {
        update(item => ({ ...item, status: "stopped" }));
      } else {
        const reason = controller.signal.aborted ? "ORB took too long to respond. Try again."
          : error instanceof Error ? error.message : "ORB couldn’t respond. Try again.";
        update(item => ({ ...item, status: "error", answer: reason }));
      }
    } finally {
      window.clearTimeout(timer);
      if (request.current === controller) request.current = null;
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(draft);
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void ask(draft);
    }
  }

  const status = last?.status === "waiting" ? "ORB is thinking."
    : last?.status === "streaming" ? "ORB is responding."
      : last?.status === "error" ? "Response failed. You can retry."
        : last?.status === "stopped" ? "Response stopped."
          : last?.status === "complete" ? "ORB response complete." : "";

  return <dialog ref={dialog} id={dialogId} className={`${styles.dialog}${mode === "voice" ? ` ${styles.voice}` : ""}`}
    aria-labelledby={`${id}-title`} aria-describedby={`${id}-subtitle`}
    onCancel={event => { event.preventDefault(); close(); }}>
    <header className={styles.header}>
      <div className={styles.identity}>
        <span className={styles.mark} aria-hidden="true" />
        <div>
          <h2 id={`${id}-title`} className={styles.heading}>{mode === "voice" ? "Talk with ORB" : "Chat with ORB"}</h2>
          <p id={`${id}-subtitle`} className={styles.subtitle}>{lesson.title}</p>
        </div>
      </div>
      <button type="button" ref={closeButton} className={styles.close} aria-label="Close lesson chat" onClick={close}>
        <OrbIcon name="close" />
      </button>
    </header>

    {mode === "voice" ? <OrbVoice className={styles.voiceContent} lesson={lessonId}
      history={completedMessages(turns)} onTurn={saveVoiceTurn} onReturnToChat={() => onModeChange("chat")} />
    : <>
      <div ref={history} className={styles.history} role="region" tabIndex={0} aria-label="Lesson conversation"
        data-empty={turns.length === 0 || undefined} onScroll={event => {
        const node = event.currentTarget;
        keepAtBottom.current = node.scrollHeight - node.scrollTop - node.clientHeight < 72;
      }}>
        {turns.length === 0 && <p className={styles.empty}>{lesson.welcome}</p>}
        {turns.map(turn => <div key={turn.id}>
          <div className={styles.message} data-role="user">
            <span className={styles.messageRole}>You</span>
            <p className={styles.messageBody}>{turn.question}</p>
          </div>
          <div className={styles.message} data-role="assistant">
            <span className={styles.messageRole}>ORB</span>
            {turn.status === "waiting" ? <div className="orb-typing" aria-hidden="true"><span /><span /><span /></div>
              : turn.answer ? <div className={styles.messageBody}>
                <FormattedMessage content={turn.answer} />
                {turn.status === "streaming" && <span className="orb-stream-cursor" aria-hidden="true" />}
              </div> : <p className={styles.messageBody}>Response stopped.</p>}
            {turn === last && !busy && (turn.status === "error" || turn.status === "stopped") && <button type="button"
              className={styles.suggestion} onClick={() => void ask(turn.question, turn)}>Retry response</button>}
          </div>
        </div>)}
        {showSuggestions && <section className={styles.questionGroup} aria-labelledby={`${id}-suggestions`}>
          <div className={styles.suggestionsHead}>
            <h3 id={`${id}-suggestions`}>Suggested questions</h3>
            {questionPool.length > questionsPerPage &&
              <button type="button" className={styles.moreQuestions} onClick={moreQuestions}>More questions</button>}
          </div>
          <div className={styles.suggestions} aria-live="polite">
            {suggestedQuestions.map(prompt => <button key={prompt} type="button" className={styles.suggestion}
              onClick={() => {
                history.current?.focus({ preventScroll: true });
                moreQuestions();
                void ask(prompt);
              }}>{prompt}</button>)}
          </div>
        </section>}
      </div>

      <form className={styles.composer} onSubmit={submit}>
        <label className={styles.eyebrow} htmlFor={`${id}-message`}>Message ORB</label>
        <div className={styles.field}>
          <textarea ref={input} id={`${id}-message`} className={styles.input} rows={1} maxLength={maxLength} value={draft}
            placeholder="Ask about this lesson…" onKeyDown={onInputKeyDown}
            onChange={event => setDraft(event.target.value)} />
          <div className={styles.actions}>
            <p className={styles.status} role="status" aria-atomic="true" data-error={last?.status === "error" || undefined}>{status}</p>
            <button type="button" className={styles.modeSwitch} aria-label="Switch to voice mode" title="Voice mode" onClick={openVoice}>
              <OrbIcon name="mic" />
            </button>
            {busy ? <button type="button" className={styles.send} aria-label="Stop response" title="Stop response"
              onClick={() => request.current?.abort()}><OrbIcon name="stop" /></button>
              : <button type="submit" className={styles.send} aria-label="Send message" title="Send message"
                disabled={!draft.trim()}><span aria-hidden="true">↑</span></button>}
          </div>
        </div>
        <p className={styles.hint}>Enter to send · Shift + Enter for a new line</p>
      </form>
    </>}
  </dialog>;
}
