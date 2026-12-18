import type { ReactNode } from "react";
import LessonOrb, { type LessonOrbCopy } from "./lesson-orb";
import LessonVideoCard, { type LessonVideo } from "./lesson-video-card";
import styles from "./lesson-article-cards.module.css";

export default function LessonArticleCards({ video, orb, children }: {
  video: LessonVideo;
  orb: LessonOrbCopy;
  children: ReactNode;
}) {
  return <div className={styles.stack}>
    <LessonVideoCard video={video} />
    <div className={styles.between}>{children}</div>
    <LessonOrb {...orb} inArticle />
  </div>;
}
