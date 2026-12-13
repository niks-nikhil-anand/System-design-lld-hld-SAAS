import { HeroSocialLinks } from "@/components/hero-social-links";
import { site } from "@/data/site";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import hero from "@/components/home-hero.module.css";
import { HomeChatbot } from "@/components/home-chatbot";
import { NavSymbol } from "@/components/nav-symbol";
import { Shell } from "@/components/site";
import paths from "../paths.module.css";
import styles from "./detail.module.css";

const slug = "beginner-to-advanced";
const title = "Beginner to Advanced System Design";
export const metadata: Metadata = { title };
export function generateStaticParams() { return [{ slug }]; }

type CurriculumModule = {
  category: string;
  title: string;
  summary: string;
  count: number;
  unit: "topics" | "challenges";
  minutes: number;
  lesson?: { title: string; href: string };
};

const modules: CurriculumModule[] = [
  { category: "Foundations", title: "Start with the request", summary: "Networking, DNS, HTTP, and the path from client to server.", count: 4, unit: "topics", minutes: 20 },
  { category: "Traffic & compute", title: "One server is never enough", summary: "Load balancing, health checks, and horizontal scale.", count: 5, unit: "topics", minutes: 25, lesson: { title: "Load balancing", href: "/topics/load-balancing" } },
  { category: "Performance", title: "Keep the hot path fast", summary: "Caching, CDNs, and making repeated reads inexpensive.", count: 4, unit: "topics", minutes: 30 },
  { category: "Data at scale", title: "Store data with intent", summary: "Indexes, replication, partitioning, and data choices.", count: 6, unit: "topics", minutes: 35 },
  { category: "Distributed systems", title: "Expect partial failure", summary: "Queues, retries, consistency, and graceful recovery.", count: 7, unit: "topics", minutes: 40 },
  { category: "Capstone", title: "Bring it all together", summary: "Design a complete system and explain its trade-offs.", count: 3, unit: "challenges", minutes: 45 },
];
const totals = { topics: 0, challenges: 0 };
for (const { unit, count } of modules) totals[unit] += count;

const stages = [
  ["network", "Request", "Networking"],
  ["server", "Traffic", "Load balancing"],
  ["database", "Data", "Storage"],
  ["layers", "Scale", "Architecture"],
] as const;
const outcomes = [
  ["Trace a request", "Understand the journey from client to database."],
  ["Design for growth", "Know where to add capacity as demand rises."],
  ["Reason about failure", "Build around timeouts, retries, and partial outages."],
];

export default async function PathDetail({ params }: { params: Promise<{ slug: string }> }) {
  if ((await params).slug !== slug) notFound();

  return <Shell>
    <div className={`learning-paths-page ${paths.page}`}>
      <section className={hero.hero} aria-labelledby="path-title">
        <div className={hero.wrap}>
          <nav className={`${paths.crumbs} ${styles.crumbs}`} aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            <Link href="/learning-paths">Learning paths</Link><span aria-hidden="true">/</span>
            <span aria-current="page">Beginner to Advanced</span>
          </nav>
          <div className={hero.layout}>
            <div className={hero.copy}>
              <span className={hero.eyebrow}>Self-paced learning path</span>
              <h1 id="path-title">Beginner to Advanced <em>System Design</em></h1>
              <p>Build a working mental model of how modern software systems are designed. Start with the request, follow the data, and learn how to handle growth and failure.</p>
              <div className={styles.facts}>{modules.length} modules · About 6 weeks</div>
              <small className={styles.byline}>{site.name} Editorial · Updated October 2025</small>
              <HeroSocialLinks/>
            </div>
            <ol className={`${paths.steps} ${styles.route}`} aria-label="Your route through the system">
              {stages.map(([icon, name, subject]) => <li key={name}>
                <span className={paths.node}><NavSymbol name={icon}/></span>
                <div><strong>{name}</strong><small>{subject}</small></div>
              </li>)}
            </ol>
          </div>
        </div>
      </section>

      <div className={`${paths.section} ${styles.layout}`}>
        <aside className={styles.summary} aria-label="Path summary">
          <span className={paths.label}>Your learning route</span>
          <h2>{title}</h2>
          <p>{modules.length} modules · About 6 weeks</p>
          <div className={hero.actions}><a href="#modules">View modules <NavSymbol name="arrow"/></a></div>
        </aside>
        <div className={styles.syllabus}>
          <section aria-labelledby="outcomes">
            <h2 id="outcomes">What you’ll learn</h2>
            <p>By the end, you’ll be able to break a system into its core components, reason about bottlenecks, and explain the trade-offs behind an architecture.</p>
            <ul className={styles.outcomes}>{outcomes.map(([name, copy]) => <li key={name}>
              <h3>{name}</h3><p>{copy}</p>
            </li>)}</ul>
          </section>
          <section aria-labelledby="modules">
            <h2 id="modules" className={styles.target} tabIndex={-1}>Modules</h2>
            <p>{modules.length} modules · {totals.topics} topics · {totals.challenges} challenges</p>
            <ol className={styles.modules}>{modules.map((module, index) => <li key={module.title}>
              <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <span className={paths.label}>{module.category}</span>
                <h3>{module.title}</h3>
                <p>{module.summary}</p>
                <div className={styles.facts}>{module.count} {module.unit} · {module.minutes} min</div>
                {module.lesson && <Link className={paths.pathLink} href={module.lesson.href}>Read the {module.lesson.title.toLowerCase()} lesson <NavSymbol name="arrow"/></Link>}
              </div>
            </li>)}</ol>
          </section>
        </div>
      </div>

      <section className={paths.band} aria-labelledby="related-title">
        <div className={paths.section}>
          <h2 id="related-title">Keep exploring</h2>
          <div className={hero.actions}>
            <Link href="/academy">Browse the academy <NavSymbol name="arrow"/></Link>
            <Link href="/learning-paths">Back to learning paths <NavSymbol name="arrow"/></Link>
          </div>
        </div>
      </section>
      <HomeChatbot/>
    </div>
  </Shell>;
}
