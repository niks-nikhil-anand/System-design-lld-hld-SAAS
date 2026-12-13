import HomeHero from "@/components/home-hero";
import Link from "next/link";
import { Shell } from "@/components/site";
import { HomeChatbot } from "@/components/home-chatbot";
import { ReelsShowcase } from "@/components/reels-gallery";

const categories = [
  ["System Design", "Scalability, availability and the trade-offs behind real production systems.", "48 topics", "▦"],
  ["High-Level Design", "Components, data flow and capacity estimates for end-to-end products.", "32 case studies", "⌘"],
  ["Low-Level Design", "Classes, interfaces, SOLID and the patterns that keep code changeable.", "26 exercises", "◇"],
  ["Distributed Systems", "Consensus, replication, partitions and what happens when the network lies.", "22 topics", "⠿"],
  ["Data Structures & Algorithms", "Patterns, complexity and step-by-step visual walkthroughs.", "140 algorithms", "‹ ›"],
  ["Database Engineering", "Indexes, isolation levels, sharding and choosing the right store.", "30 topics", "▤"],
  ["Software Architecture", "Monoliths, microservices, hexagonal and event-driven styles.", "19 topics", "⌂"],
  ["Backend Engineering", "APIs, auth, background jobs, observability and deployment.", "35 topics", "▣"],
];
const designs = [
  ["BEGINNER", "18 min", "URL Shortener", "Base62 IDs, read-heavy caching and 301 vs 302 redirects at 100:1 read/write.", "Hashing", "Cache", "KV store"],
  ["ADVANCED", "34 min", "WhatsApp Architecture", "Persistent connections, message fan-out, delivery receipts and E2E key exchange.", "WebSockets", "Erlang", "Queues"],
  ["INTERMEDIATE", "27 min", "Instagram Architecture", "Feed generation with fan-out on write vs read, media pipelines and CDNs.", "Feeds", "CDN", "Sharding"],
  ["ADVANCED", "31 min", "Netflix Architecture", "Open Connect edge caching, adaptive bitrate streaming and chaos engineering.", "CDN", "Microservices"],
  ["INTERMEDIATE", "29 min", "YouTube Architecture", "Upload, transcode and serve: chunked uploads, DAG transcoding and view counting.", "Blob storage", "Workers"],
  ["ADVANCED", "33 min", "Uber Architecture", "Geospatial indexing with H3, driver matching and surge pricing under load.", "Geohash", "Matching"],
];
const algorithms = [
  ["Dijkstra's Shortest Path", "Graphs · O((V+E) log V)", "MED"],
  ["Binary Search on Answer", "Search · O(log n)", "EASY"],
  ["Sliding Window Maximum", "Deque · O(n)", "HARD"],
  ["Topological Sort (Kahn)", "Graphs · O(V+E)", "MED"],
];
const companies = [
  ["Google", "DSA-heavy · 2 system design rounds"],
  ["Amazon", "Leadership principles · LLD + HLD"],
  ["Flipkart", "Machine coding round · HLD"],
  ["Atlassian", "Values round · code design"],
];
const recent = [
  ["Idempotency keys, explained with a payment retry", "Backend · 11 min"],
  ["Why your cache stampede happened at 9:00 sharp", "Caching · 9 min"],
  ["Raft in 12 diagrams", "Distributed · 16 min"],
  ["Outbox pattern vs. CDC", "Architecture · 13 min"],
];
const paths = [
  ["12 modules · 22 h", "ALL LEVELS", "System Design: Beginner to Advanced", "From DNS and HTTP to multi-region active-active."],
  ["9 modules · 16 h", "INTERMEDIATE", "Master HLD", "Capacity estimation, APIs, data models and 15 case studies."],
  ["8 modules · 14 h", "INTERMEDIATE", "Master LLD", "SOLID, 12 design patterns and 8 machine-coding drills."],
  ["10 modules · 20 h", "ADVANCED", "Distributed Systems", "Clocks, consensus, replication and failure detection."],
  ["11 modules · 18 h", "BEGINNER", "Backend Engineering", "APIs, auth, queues, caching and observability."],
  ["14 modules · 40 h", "ALL LEVELS", "DSA Interview Preparation", "20 patterns, 180 problems, timed mock rounds."],
];

function SectionTitle({eyebrow,title,href,label}:{eyebrow:string;title:string;href?:string;label?:string}){return <div className="home-section-title"><div><span className="home-eyebrow">{eyebrow}</span><h2>{title}</h2></div>{href&&<Link href={href} className="home-link">{label||"All →"}</Link>}</div>}

export default function Home(){return <Shell><div className="home-page">
  <HomeHero/>
  <section className="home-section"><div className="home-wrap"><SectionTitle eyebrow="Learning categories" title="Eight disciplines. One map." href="/academy" label="Browse all topics →"/><div className="category-grid">{categories.map(([title,copy,count,icon],i)=><Link href="/academy" className="category-card" key={title}><span className="category-icon">{icon}</span><b>{title}</b><p>{copy}</p><div><small>{count}</small><span>Explore →</span></div></Link>)}</div></div></section>
  <section className="home-section home-how"><div className="home-wrap"><SectionTitle eyebrow="How Stratum works" title="Learn it. Build it. Master it."/><div className="how-grid"><div className="how-card"><span className="pillar violet-text">01 — LEARN</span><h3>Read with diagrams, not walls of text</h3><pre><span>// consistent-hashing.md</span>{'\n'}<b>hash</b>(<i>"user:4812"</i>) <em>→</em> 0x9F3A{'\n'}<em>ring lookup →</em> node-C</pre><ul><li>Technical articles</li><li>Visual explanations</li><li>Architecture diagrams</li></ul></div><div className="how-card"><span className="pillar teal-text">02 — BUILD</span><h3>Drag services onto a live canvas</h3><div className="mini-canvas"><span>API</span><i>→</i><b>Redis</b></div><ul><li>Interactive architecture editor</li><li>LLD playground</li><li>Hands-on engineering challenges</li></ul></div><div className="how-card"><span className="pillar">03 — MASTER</span><h3>Prove it under interview pressure</h3><div className="quiz-opt correct"><i>B</i>Write-through keeps cache and DB in sync</div><div className="quiz-opt"><i>C</i>Write-back is always safer</div><ul><li>Dynamic quizzes</li><li>Interview preparation</li><li>ORB AI explanations</li></ul></div></div></div></section>
  <section className="home-section"><div className="home-wrap"><SectionTitle eyebrow="Featured system designs" title="How the products you use are built" href="/academy" label="All case studies →"/><div className="design-grid">{designs.map(([level,time,title,copy,...tags],i)=><Link href="/topics/load-balancing" className="design-card" key={title}><div className="design-top"><span className={`level level-${level.toLowerCase()}`}>{level}</span><span>{time}</span></div><div className={`design-visual design-visual-${i}`}><span>{String(i+1).padStart(2,"0")}</span><i/><i/><i/></div><b>{title}</b><p>{copy}</p><div className="design-tags">{tags.map(tag=><span key={tag}>{tag}</span>)}</div></Link>)}</div></div></section>
  <section className="home-section home-orb"><div className="home-wrap orb-layout"><div className="orb-copy"><span className="home-eyebrow">ORB — your engineering mentor</span><h2>Ask about the diagram you're looking at.</h2><p>ORB knows which page, section and diagram you're on. Ask why a component exists, what breaks when it fails, or turn any section into a quiz.</p><div className="orb-chips"><span>Explain like I'm a beginner</span><span>Compare alternatives</span><span>Review my architecture</span><span>Generate a quiz</span></div><Link href="/academy" className="home-link">See ORB in action →</Link></div><div className="orb-window"><div className="orb-window-head"><div><i aria-hidden="true" /><b>ORB</b></div><span>▣　URL Shortener · Caching layer</span></div><div className="orb-chat"><div className="orb-user">Why do we need Redis in this architecture?</div><div className="orb-answer"><i aria-hidden="true" /><div>Redis acts as an <b>in-memory caching layer</b>. It reduces repeated database queries and improves response latency. Let's explore how it fits into this request flow.<div className="request-flow"><span>GET /aZ3k</span> → <b>Redis 0.8 ms</b> → miss → <span>Postgres 14 ms</span></div></div></div><div className="orb-input">Ask about this page… <span>↵</span></div></div></div></div></section>
  <section id="playground" className="home-section"><div className="home-wrap"><SectionTitle eyebrow="Architecture playground" title="A real editor, not a picture of one." href="/playground" label="Start Building"/><div className="editor"><div className="editor-toolbar"><span>playground /　<b>Notification System</b>　<small>saved locally</small></span><div><button>Undo</button><button>Export</button><button className="run">▶ Run simulation</button></div></div><div className="editor-body"><aside><label>Components</label>{["Client","API Gateway","Load Balancer","Kafka topic","Worker pool","Redis","S3 bucket"].map(x=><span key={x}>◈　{x}</span>)}</aside><div className="editor-canvas"><div className="editor-card e1">Order Service</div><div className="editor-card e2">Notify API</div><div className="editor-card e3">Kafka: notify.v1</div><div className="editor-card e4">Push / Email / SMS</div><i className="editor-line el1"/><i className="editor-line el2"/><i className="editor-line el3"/></div></div><div className="editor-status"><span>● healthy</span><span>throughput 8.2k msg/s</span><span>p95 120 ms</span><span>consumer lag rising</span></div></div></div></section>
  <section className="home-section home-discovery"><div className="home-wrap discovery-grid"><div id="algorithms"><SectionTitle eyebrow="" title="Popular algorithms" href="/algorithms"/><div className="discovery-list">{algorithms.map(([title,meta,diff])=><Link href="/algorithms" key={title}><span><b>{title}</b><small>{meta}</small></span><i className={`diff-${diff.toLowerCase()}`}>{diff}</i></Link>)}</div></div><div id="companies"><SectionTitle eyebrow="" title="Company interview prep" href="/companies"/><div className="discovery-list">{companies.map(([name,meta])=><Link href="/companies" key={name}><span><b>{name}</b><small>{meta}</small></span><i>→</i></Link>)}</div></div><div><SectionTitle eyebrow="" title="Recently published" href="/blog"/><div className="discovery-list recent-list">{recent.map(([title,meta])=><Link href="/blog" key={title}><span><b>{title}</b><small>{meta}</small></span></Link>)}</div></div></div></section>
  <section className="home-section"><div className="home-wrap"><SectionTitle eyebrow="Learning paths" title="Follow a route, not a reading list." href="/learning-paths" label="All paths →"/><div className="path-home-grid">{paths.map(([meta,level,title,copy],i)=><Link href="/learning-paths/beginner-to-advanced" className="path-home-card" key={title}><div className="path-home-meta"><span>{meta}</span><i>{level}</i></div><b>{title}</b><p>{copy}</p>{i===0&&<div className="path-segments">{[1,2,3,4,5].map(x=><i key={x}/>)}</div>}</Link>)}</div></div></section>
  <section className="home-section home-latest"><div className="home-wrap"><SectionTitle eyebrow="Latest articles" title="From the engineering journal" href="/blog" label="Read the blog →"/><div className="latest-grid"><Link href="/blog/transactional-outbox"><div className="latest-art outbox-art"><span>Writer</span><i>→</i><b>Outbox</b></div><span className="home-eyebrow">Architecture</span><h3>The transactional outbox, without the hand-waving</h3><p>How to publish events exactly when your database commits — and the edge cases that bite.</p><small>Dec 8, 2026 · 13 min read</small></Link><Link href="/blog"><pre className="latest-art sql-art"><b>SELECT</b> * <b>FROM</b> orders{'\n'}<b>WHERE</b> user_id = $1{'\n'}<b>ORDER BY</b> created_at <b>DESC</b>{'\n'}<b>LIMIT</b> 20;{'\n'}<span>-- Index Scan using idx_user_created</span></pre><span className="home-eyebrow">Databases</span><h3>Composite indexes: the column order actually matters</h3><p>Reading EXPLAIN output for the three queries every app runs.</p><small>Dec 2, 2026 · 10 min read</small></Link><Link href="/blog"><div className="latest-art raft-art"><span>Leader</span><i>→</i><b>F1</b><b>F2</b></div><span className="home-eyebrow">Distributed systems</span><h3>Raft in 12 diagrams</h3><p>Leader election, log replication and why terms exist.</p><small>Nov 26, 2026 · 16 min read</small></Link></div></div></section>
  <ReelsShowcase variant="home"/>
<HomeChatbot/>
</div></Shell>}
