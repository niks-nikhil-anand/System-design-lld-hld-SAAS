import styles from "./lesson-article-cards.module.css";

export type LessonVideo = {
  title: string;
  publisher: string;
  url: string;
  summary: string;
  duration?: string;
};

export default function LessonVideoCard({ video }: { video: LessonVideo }) {
  return <aside className={`${styles.card} ${styles.video}`} aria-label="YouTube companion video">
    <span className={styles.mark} aria-hidden="true">▶</span>
    <div className={styles.copy}>
      <p className={styles.eyebrow}>{[video.publisher, video.duration].filter(Boolean).join(" · ")}</p>
      <h3>{video.title}</h3>
      <p>{video.summary}</p>
    </div>
    <div className={styles.actions}>
      <a className={styles.watchLink} href={video.url} target="_blank" rel="noreferrer">
        Watch on YouTube <span aria-hidden="true">↗</span>
      </a>
    </div>
  </aside>;
}
