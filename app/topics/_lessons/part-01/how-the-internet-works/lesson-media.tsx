import { reels, watchVideo } from "./media";
import styles from "./lesson-media.module.css";

export default function LessonMedia() {
  return <section id="reels" className={styles.media} aria-labelledby="lesson-media-heading">
    <h2 id="lesson-media-heading">Watch and review</h2>
    <div className={styles.links}>
      <a className={styles.companion} href={watchVideo.url} target="_blank" rel="noreferrer">
        <span className={styles.play} aria-hidden="true">▶</span>
        <div>
          <p className={styles.label}>Companion video · {watchVideo.publisher}</p>
          <h3>{watchVideo.title}</h3>
          <p className={styles.description}>Watch on YouTube</p>
        </div>
        <span className={styles.external} aria-hidden="true">↗</span>
        <span className={styles.srOnly}>Opens in a new tab</span>
      </a>
      {reels.map(reel => <a key={reel.url} href={reel.url} target="_blank" rel="noreferrer">
        <span className={styles.play} aria-hidden="true">▶</span>
        <div>
          <p className={styles.label}>Reel · {reel.label}</p>
          <h3>{reel.title}</h3>
          <p className={styles.description}>{reel.summary}</p>
        </div>
        <span className={styles.external} aria-hidden="true">↗</span>
        <span className={styles.srOnly}>Opens on YouTube in a new tab</span>
      </a>)}
    </div>
  </section>;
}
