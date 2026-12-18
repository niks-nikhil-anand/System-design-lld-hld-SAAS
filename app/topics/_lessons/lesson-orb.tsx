"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { OrbIcon } from "@/components/orb-voice-art";
import type { OrbLesson } from "@/data/orb-lessons";
import LessonChat, { type LessonChatMode } from "./lesson-chat";
import articleStyles from "./lesson-article-cards.module.css";
import styles from "./lesson-orb.module.css";

const LessonOrbContext = createContext<{
  dialogId: string;
  mode: LessonChatMode | null;
  open: (mode: LessonChatMode, trigger: HTMLButtonElement) => void;
} | null>(null);

export function LessonOrbProvider({ lessonId, children }: {
  lessonId: OrbLesson;
  children: ReactNode;
}) {
  const [mode, setMode] = useState<LessonChatMode | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const dialogId = `${lessonId}-lesson-chat`;

  function openLessonChat(nextMode: LessonChatMode, trigger: HTMLButtonElement) {
    opener.current = trigger;
    setMode(nextMode);
  }

  function closeLessonChat() {
    setMode(null);
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  }

  return <LessonOrbContext.Provider value={{ dialogId, mode, open: openLessonChat }}>
    {children}
    <LessonChat key={lessonId} dialogId={dialogId} lessonId={lessonId}
      mode={mode} onModeChange={setMode} onClose={closeLessonChat} />
  </LessonOrbContext.Provider>;
}

export type LessonOrbCopy = { guideId: string; title: string; description: string };

export default function LessonOrb({ guideId, title, description, inArticle = false }: LessonOrbCopy & { inArticle?: boolean }) {
  const orb = useContext(LessonOrbContext);
  if (!orb) throw new Error("LessonOrb needs a LessonOrbProvider.");
  const headingId = `${guideId}-title`;
  const Heading = inArticle ? "h3" : "h2";

  return <section id={guideId} className={inArticle ? `${styles.guide} ${articleStyles.card}` : styles.guide}
    aria-labelledby={headingId}>
    <span className={inArticle ? `${styles.mark} ${articleStyles.mark}` : styles.mark} aria-hidden="true" />
    <div className={inArticle ? `${styles.copy} ${articleStyles.copy}` : styles.copy}>
      <Heading id={headingId}>{title}</Heading>
      <p>{description}</p>
    </div>
    <div className={inArticle ? `${styles.actions} ${articleStyles.actions}` : styles.actions}>
      <button type="button" className={styles.chat} aria-haspopup="dialog"
        aria-controls={orb.dialogId} aria-expanded={orb.mode === "chat"}
        onClick={event => orb.open("chat", event.currentTarget)}>
        <OrbIcon name="chat" /> Chat with ORB
      </button>
      <button type="button" className={styles.voice} aria-haspopup="dialog"
        aria-controls={orb.dialogId} aria-expanded={orb.mode === "voice"}
        onClick={event => orb.open("voice", event.currentTarget)}>
        <OrbIcon name="mic" /> Talk with ORB
      </button>
    </div>
  </section>;
}
