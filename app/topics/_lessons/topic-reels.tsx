import styles from "./lesson.module.css";

export type TopicReel = {
  title: string;
  summary: string;
  label: string;
  url: string;
};

export default function TopicReels({ reels, description }: { reels: readonly TopicReel[]; description: string }) {
  return <section id="reels" className={styles.section} aria-labelledby="reels-heading">
    <h2 id="reels-heading">Topic reels</h2>
    <p>{description}</p>
    <div className={styles.reelGrid}>
      {reels.map(reel => <a className={styles.reel} key={reel.url} href={reel.url} target="_blank" rel="noreferrer">
        <span className={styles.playMark} aria-hidden="true">▶</span>
        <div><span className={styles.label}>{reel.label} · YouTube</span><h3>{reel.title}</h3><p>{reel.summary}</p></div>
        <span aria-hidden="true">↗</span>
      </a>)}
    </div>
  </section>;
}
