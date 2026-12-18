import styles from "./lesson.module.css";

export default function LessonVideoCard({ video }: { video: {
  title: string;
  publisher: string;
  url: string;
  summary: string;
  duration?: string;
} }) {
  return <aside className={styles.watch} aria-label="YouTube companion video">
    <div className={styles.watchDetails}>
      <span className={styles.playMark} aria-hidden="true">▶</span>
      <div>
        <p className={styles.label}>{[video.publisher, video.duration].filter(Boolean).join(" · ")}</p>
        <h3>{video.title}</h3>
        <p>{video.summary}</p>
      </div>
    </div>
    <a href={video.url} target="_blank" rel="noreferrer">Watch on YouTube <span aria-hidden="true">↗</span></a>
  </aside>;
}
