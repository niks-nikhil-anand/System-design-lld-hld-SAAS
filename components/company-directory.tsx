"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { companyPrep, companyTracks } from "@/data/companies";

const levelTone: Record<string, string> = { EASY: "easy", MED: "med", HARD: "hard" };

function topicHref(topic: string) {
  if (/algorithm|graph|coding/i.test(topic)) return "/algorithms";
  if (/load balanc/i.test(topic)) return "/topics/load-balancing";
  return "/academy";
}

const companyLogos: Record<string, { src: string; alt: string }> = {
  google: { src: "/logo/google_2702602.png", alt: "Google logo" },
  amazon: { src: "/logo/Amazon.png", alt: "Amazon logo" },
  meta: { src: "/logo/meta_6033716.png", alt: "Meta logo" },
};

function CompanyMark({ id, name, mark }: { id: string; name: string; mark: string }) {
  const logo = companyLogos[id];
  return <span className={`co-company-mark mark-${id}`}>
    {logo ? <Image className={`co-company-logo logo-${id}`} src={logo.src} alt={logo.alt} width={42} height={42} /> : <span aria-label={`${name} mark`}>{mark}</span>}
  </span>;
}

export default function CompanyDirectory() {
  const [query, setQuery] = useState("");
  const [track, setTrack] = useState("All");
  const [difficulty, setDifficulty] = useState("All levels");
  const [selectedId, setSelectedId] = useState(companyPrep[0].id);
  const selected = companyPrep.find((company) => company.id === selectedId) || companyPrep[0];
  const visible = useMemo(() => companyPrep.filter((company) => {
    const matchesQuery = `${company.name} ${company.sector} ${company.summary} ${company.focus.join(" ")}`.toLowerCase().includes(query.toLowerCase());
    const matchesTrack = track === "All" || company.focus.includes(track);
    const matchesDifficulty = difficulty === "All levels" || company.difficulty === difficulty;
    return matchesQuery && matchesTrack && matchesDifficulty;
  }), [query, track, difficulty]);

  return <div className="companies-page">
    <div className="co-wrap">
      <section className="co-hero">
        <div className="co-hero-copy"><nav className="co-crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span>Companies</span></nav><span className="co-eyebrow"><i /> INTERVIEW PREP</span><h1>Know the company.<br /><span>Show how you think.</span></h1><p>Explore sample interview paths, practice questions, and focused prep topics for the engineering teams you want to join.</p><div className="co-trust"><span>{companyPrep.length} company guides</span><i>·</i><span>Sample practice data</span><i>·</i><span>Free to explore</span></div></div>
        <div className="co-hero-art" aria-hidden="true"><div className="co-orbit orbit-one" /><div className="co-orbit orbit-two" /><div className="co-hero-center"><span>STRATUM</span><b>Interview<br />Playbook</b><small>coding · design · impact</small></div><div className="co-float co-float-a"><span>01</span> Coding</div><div className="co-float co-float-b"><span>02</span> System design</div><div className="co-float co-float-c"><span>03</span> Behavioral</div></div>
      </section>

      <section className="co-discovery" aria-labelledby="co-discovery-title"><div className="co-section-heading"><div><span className="co-eyebrow"><i /> COMPANY DIRECTORY</span><h2 id="co-discovery-title">Pick a team to prepare for.</h2><p>Search by company, filter by interview focus, then open a guide to see a sample round map.</p></div><span className="co-mono co-muted">{visible.length} / {companyPrep.length} GUIDES</span></div>
        <div className="co-tools"><label className="co-search"><span>⌕</span><input aria-label="Search companies" placeholder="Search companies or focus areas" value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>⌘ K</kbd></label><label className="co-level-select"><span>Difficulty</span><select aria-label="Filter by difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option>All levels</option><option value="EASY">Easy</option><option value="MED">Medium</option><option value="HARD">Hard</option></select></label></div>
        <div className="co-track-filters" role="group" aria-label="Filter companies by focus">{companyTracks.map((item) => <button key={item} className={track === item ? "active" : ""} aria-pressed={track === item} onClick={() => setTrack(item)}>{item}</button>)}</div>
        <div className="co-company-grid">{visible.length ? visible.map((company) => <button key={company.id} className={`co-company-card ${selectedId === company.id ? "selected" : ""}`} aria-pressed={selectedId === company.id} onClick={() => setSelectedId(company.id)}><div className="co-card-head"><CompanyMark id={company.id} name={company.name} mark={company.mark} /><span className={`co-level ${levelTone[company.difficulty]}`}>{company.difficulty}</span></div><span className="co-sector">{company.sector}</span><b>{company.name}</b><p>{company.summary}</p><div className="co-tags">{company.focus.map((item) => <span key={item}>{item}</span>)}</div><div className="co-card-foot"><span>{String(company.rounds.length).padStart(2, "0")} sample rounds</span><i>↗</i></div></button>) : <div className="co-empty">No company guides match those filters. Try another search or focus area.</div>}</div>
      </section>

      <section className="co-detail" aria-labelledby="co-detail-title"><div className="co-detail-head"><div className="co-detail-company"><CompanyMark id={selected.id} name={selected.name} mark={selected.mark} /><div><span className="co-eyebrow"><i /> SAMPLE PREP GUIDE</span><h2 id="co-detail-title">{selected.name}</h2><span className="co-sector">{selected.sector}</span></div></div><span className={`co-level ${levelTone[selected.difficulty]}`}>{selected.difficulty} PREP</span></div><p className="co-summary">{selected.summary}</p><div className="co-detail-grid">
          <div className="co-rounds"><div className="co-detail-label"><span>ROUND MAP</span><small>{selected.rounds.length} sample rounds</small></div>{selected.rounds.map((round, index) => <article key={round.name} className="co-round"><span className="co-round-num">{String(index + 1).padStart(2, "0")}</span><div className="co-round-main"><div><h3>{round.name}</h3><span className="co-round-type">{round.level}</span></div><p>{round.focus}</p></div><span className="co-round-duration">{round.duration}</span></article>)}</div>
          <aside className="co-prep-aside"><div className="co-aside-block"><div className="co-detail-label"><span>PRACTICE PROMPTS</span><small>Sample questions</small></div>{selected.questions.map((question, index) => <div key={question} className="co-question"><span>{String(index + 1).padStart(2, "0")}</span><p>{question}</p></div>)}</div><div className="co-aside-block"><div className="co-detail-label"><span>FOCUSED PREP</span><small>Explore topics</small></div><div className="co-topic-links">{selected.topics.map((topic) => <Link key={topic} href={topicHref(topic)}>{topic}<span>↗</span></Link>)}</div></div><div className="co-signal"><span>WHAT TO SHOW</span><p>{selected.signal}</p></div></aside>
        </div><p className="co-disclaimer">Sample practice guide for learning. Interview rounds and expectations vary by role, level, team, and location.</p></section>
      <section className="co-bottom-note"><span className="co-eyebrow"><i /> PREP WITH PURPOSE</span><p>Use the round map as a starting point. Practice explaining your assumptions, choices, and trade-offs out loud.</p><Link href="/algorithms">Explore algorithms <span>↗</span></Link></section>
    </div>
    <button className="co-orb-fab" type="button"><i aria-hidden="true" />Ask ORB<span>⌘J</span></button>
  </div>;
}
