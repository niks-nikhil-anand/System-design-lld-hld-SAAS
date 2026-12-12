"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { reels, type Reel } from "@/components/reels-data";

type Platform = "All platforms" | Reel["platform"];
type Category = "All topics" | Reel["category"];

function PlatformMark({ platform }: { platform: Reel["platform"] }) {
  if (platform === "YouTube") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.6 3.6 12 3.6 12 3.6s-7.6 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.8.5 9.4.5 9.4.5s7.6 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg>;
  if (platform === "Instagram") return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.8" r=".8" fill="currentColor" stroke="none"/></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3v11.2a4.1 4.1 0 1 1-3.3-4V7a7.2 7.2 0 1 0 7.1 7.2V9.3a8.5 8.5 0 0 0 3.7.9V6.7A4.8 4.8 0 0 1 17 3H14Z"/></svg>;
}

export function ReelCard({ reel, compact = false }: { reel: Reel; compact?: boolean }) {
  const [playing, setPlaying] = useState(false);
  return <article className={`reel-card${compact ? " is-compact" : ""}`}>
    <div className="reel-frame">
      {playing ? <iframe src={`https://www.youtube-nocookie.com/embed/${reel.id}?autoplay=1&rel=0`} title={reel.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/> : <>
        <img src={`https://i.ytimg.com/vi/${reel.id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async"/>
        <button type="button" className="reel-play" aria-label={`Play ${reel.title}`} onClick={() => setPlaying(true)}><span>▶</span></button>
        <a className="reel-original-link" href={reel.url} target="_blank" rel="noreferrer" aria-label={`Open original video on ${reel.platform}`}>↗</a>
      </>}
      <span className="reel-platform"><PlatformMark platform={reel.platform}/>{reel.platform}</span>
    </div>
    <div className="reel-card-copy"><span className="reel-category">{reel.category}</span><h3><a href={reel.url} target="_blank" rel="noreferrer">{reel.title}</a></h3>{reel.creator && <p>{reel.creator}</p>}</div>
  </article>;
}

export function ReelsShowcase({ variant = "home" }: { variant?: "home" | "blog" }) {
  const heading = variant === "home" ? "Engineering, in a minute." : "Quick watches for curious engineers.";
  const eyebrow = variant === "home" ? "Short-form learning" : "Reels & shorts";
  return <section className={`reels-showcase reels-showcase-${variant}`} aria-labelledby={`reels-${variant}-heading`}>
    <div className="reels-showcase-inner">
      <div className="reels-showcase-heading"><div><span className="reels-eyebrow">{eyebrow}</span><h2 id={`reels-${variant}-heading`}>{heading}</h2><p>Short engineering explainers from creators across the web.</p></div><Link href="/reels" className="reels-view-all">View All Reels <span>↗</span></Link></div>
      <div className="reels-showcase-grid">{reels.map((reel) => <ReelCard key={reel.id} reel={reel} compact/>)}</div>
    </div>
  </section>;
}

export function ReelsGallery() {
  const [platform, setPlatform] = useState<Platform>("All platforms");
  const [category, setCategory] = useState<Category>("All topics");
  const filtered = useMemo(() => reels.filter((reel) => (platform === "All platforms" || reel.platform === platform) && (category === "All topics" || reel.category === category)), [platform, category]);
  const platforms: Platform[] = ["All platforms", "YouTube", "Instagram", "TikTok"];
  const categories: Category[] = ["All topics", "System Design", "Interview Prep"];

  return <div className="reels-page"><section className="reels-hero"><div className="reels-page-wrap"><span className="reels-eyebrow">STRATUM REELS</span><h1>Big ideas.<br/><span>Short watch.</span></h1><p>System design and engineering, distilled into quick videos from creators worth learning from.</p><div className="reels-count"><b>{reels.length}</b> verified videos <i/> More platforms coming as we add verified posts</div></div></section>
    <section className="reels-library reels-page-wrap" aria-label="Browse short videos">
      <div className="reels-filters"><div className="reels-filter-group" aria-label="Filter by platform">{platforms.map((item) => <button key={item} type="button" className={platform === item ? "active" : ""} aria-pressed={platform === item} onClick={() => setPlatform(item)}>{item === "All platforms" ? item : <><PlatformMark platform={item}/>{item}</>}</button>)}</div><div className="reels-filter-group topic-filters" aria-label="Filter by topic">{categories.map((item) => <button key={item} type="button" className={category === item ? "active" : ""} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div></div>
      {filtered.length ? <div className="reels-grid">{filtered.map((reel) => <ReelCard key={reel.id} reel={reel}/>)}</div> : <div className="reels-empty"><span>✳</span><h2>No verified reels here yet</h2><p>We haven’t added verified {platform === "All platforms" ? "videos" : `${platform} posts`} for this topic. Check back as the library grows.</p><button type="button" onClick={() => { setPlatform("All platforms"); setCategory("All topics"); }}>Reset filters</button></div>}
    </section>
  </div>;
}
