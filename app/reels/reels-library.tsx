"use client";

import { useState } from "react";
import { reels, type Reel } from "@/components/reels-data";
import { PlatformMark, ReelCard } from "@/components/reels-gallery";
import styles from "./reels.module.css";

const platforms = [...new Set(reels.map(reel => reel.platform))];
const topics = [...new Set(reels.map(reel => reel.category))].sort();

export function ReelsLibrary() {
  const [platform, setPlatform] = useState<Reel["platform"] | null>(null);
  const [topic, setTopic] = useState<Reel["category"] | null>(null);
  const filtered = reels.filter(reel =>
    (!platform || reel.platform === platform) && (!topic || reel.category === topic)
  );

  return <section className={styles.library} aria-labelledby="reels-library-title">
    <div className={styles.toolbar}>
      <h2 id="reels-library-title">Browse reels</h2>
      {platforms.length > 1 && <div className={styles.filters} role="group" aria-label="Filter by platform">
        <button type="button" aria-pressed={platform === null} onClick={() => setPlatform(null)}>All platforms</button>
        {platforms.map(item => <button key={item} type="button" aria-pressed={platform === item} onClick={() => setPlatform(item)}>
          <PlatformMark platform={item}/>{item}
        </button>)}
      </div>}
      <div className={styles.filters} role="group" aria-label="Filter by topic">
        <button type="button" aria-pressed={topic === null} onClick={() => setTopic(null)}>All topics</button>
        {topics.map(item => <button key={item} type="button" aria-pressed={topic === item} onClick={() => setTopic(item)}>{item}</button>)}
      </div>
    </div>
    <span className="sr-only" role="status">{filtered.length} {filtered.length === 1 ? "reel" : "reels"} shown</span>
    {filtered.length > 0
      ? <div className={styles.grid}>{filtered.map(reel => <ReelCard key={reel.id} reel={reel}/>)}</div>
      : <div className={styles.empty}>
          <h3>No reels match these filters</h3>
          <button type="button" onClick={() => { setTopic(null); setPlatform(null); }}>Reset filters</button>
        </div>}
  </section>;
}
