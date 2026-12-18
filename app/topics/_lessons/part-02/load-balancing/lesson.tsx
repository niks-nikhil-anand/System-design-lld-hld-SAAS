import { HeroSocialLinks } from "@/components/hero-social-links";
import Link from "next/link";
import { HomeChatbot, OrbPrompt } from "@/components/home-chatbot";
import hero from "@/components/home-hero.module.css";
import { NavSymbol } from "@/components/nav-symbol";
import { Shell } from "@/components/site";
import { loadBalancingOrbLesson } from "@/data/orb-lessons";
import InterviewQuestions from "../../interview-questions";
import { LessonOrbProvider } from "../../lesson-orb";
import LessonArticleCards from "../../lesson-article-cards";
import { ConfigExample } from "./config-example";
import { watchVideo } from "./media";
import { questions } from "./questions";
import styles from "./lesson.module.css";

const sections = [
  ["why", "Why load balancing exists"], ["l4-l7", "L4 vs L7 balancing"],
  ["algorithms", "Balancing algorithms"], ["round-robin", "Round robin"],
  ["least-connections", "Least connections"], ["health", "Health checks"],
  ["tradeoffs", "Advantages and disadvantages"], ["real-world", "Real-world applications"],
  ["mistakes", "Common mistakes"], ["interview", "Interview questions"],
];

const outcomes = [
  "Choose between L4 and L7 balancing for a given workload",
  "Pick an algorithm: round robin, least connections, or hashing",
  "Design health checks that avoid cascading failure",
  "Remove the balancer as a single point of failure",
];
const comparison = [
  ["Sees", "IP, port, TCP/UDP", "URL, headers, cookies, body"],
  ["Routing", "Per connection", "Per request, content-aware"],
  ["TLS", "Usually passthrough", "Can terminate TLS"],
  ["Throughput", "Very high, low latency", "More CPU to parse HTTP"],
  ["Examples", "AWS NLB, IPVS, Maglev", "AWS ALB, NGINX, Envoy, HAProxy"],
];
function RequestDiagram() {
  return <figure className={styles.diagram}>
    <figcaption>Request path through an L7 balancer</figcaption>
    <div className={styles.flow}>
      <div className={styles.node}><NavSymbol name="network"/><strong>Clients</strong><small>HTTPS · port 443</small></div>
      <span className={styles.connector} aria-hidden="true">↓</span>
      <div className={styles.node}><NavSymbol name="layers"/><strong>Load balancer</strong><small>TLS termination · L7</small></div>
      <div className={styles.pool}>
        {["12 connections", "9 connections", "Failed health check"].map((detail, i) =>
          <div className={styles.server} key={detail}>
            <strong>app-{i + 1}</strong><span>{i < 2 ? "Healthy" : "Offline"}</span><small>{detail}</small>
          </div>)}
      </div>
    </div>
    <div className={styles.diagramActions}>
      <OrbPrompt prompt="Walk me through the L7 load balancing diagram. How does a client request reach app-1 or app-2, and why is app-3 excluded after its health check fails?">Explain this diagram</OrbPrompt>
      <Link href="/playground">Open Playground <NavSymbol name="arrow"/></Link>
    </div>
  </figure>;
}

function Contents() {
  const links = <nav aria-label="Lesson sections">{sections.map(([id, name]) => <a key={id} href={`#${id}`}>{name}</a>)}</nav>;
  return <aside className={styles.contents}>
    <div className={styles.desktopContents}><h2>On this page</h2>{links}</div>
    <details className={styles.mobileContents}><summary>On this page</summary>{links}</details>
  </aside>;
}

export default function LoadBalancingLesson() {
  return <Shell><div className={`lesson-page ${styles.page}`}><HomeChatbot><LessonOrbProvider lessonId={loadBalancingOrbLesson.id}>
    <section id="top" className={hero.hero} aria-labelledby="lesson-title">
      <div className={hero.wrap}>
        <nav className={styles.crumbs} aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/academy">System Design</Link>
          <span aria-hidden="true">/</span><span aria-current="page">Load Balancing</span>
        </nav>
        <div className={hero.layout}>
          <div className={hero.copy}>
            <span className={hero.eyebrow}>Fundamentals · Beginner</span>
            <h1 id="lesson-title">Load <em>Balancing</em></h1>
            <p>A load balancer spreads incoming requests across a pool of servers. It keeps one machine from becoming a bottleneck and routes traffic around servers that fail.</p>
            <div className={styles.meta}>22 min read · Updated <time dateTime="2026-11-30">Nov 30, 2026</time></div>
            <HeroSocialLinks/>
          </div>
          <RequestDiagram/>
        </div>
      </div>
    </section>
    <div className={styles.layout}>
      <Contents/>
      <article className={styles.article} aria-labelledby="lesson-title">
        <section><h2>What you’ll be able to do</h2>
          <ul className={styles.outcomes}>{outcomes.map(item => <li key={item}><span aria-hidden="true">✓</span>{item}</li>)}</ul>
        </section>
        <section id="why"><h2>Why load balancing exists</h2>
          <p>Once a single server can no longer handle peak traffic, you scale <strong>horizontally</strong> by adding more servers. But clients only know one address. The load balancer sits at that address, accepts every connection, and forwards each request to one healthy backend.</p>
        </section>
        <section id="l4-l7"><h2>L4 vs L7 balancing</h2>
          <p>Balancers differ in how much of the request they read. A Layer 4 balancer sees IP addresses and ports. A Layer 7 balancer parses HTTP, so it can route on paths, headers and cookies, at the cost of more CPU per request.</p>
          <div className={styles.tableWrap} role="region" aria-label="Layer 4 and Layer 7 comparison" tabIndex={0}>
            <table><thead><tr><th scope="col">Property</th><th scope="col">Layer 4 (transport)</th><th scope="col">Layer 7 (application)</th></tr></thead>
              <tbody>{comparison.map(([label, l4, l7]) => <tr key={label}><th scope="row">{label}</th><td>{l4}</td><td>{l7}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
        <LessonArticleCards video={watchVideo} orb={{
          guideId: "load-balancing-article-orb",
          title: "Ask ORB about health checks",
          description: "Explore when a failed check should take a backend out of rotation and how to avoid a cascading failure.",
        }}>
          <section id="algorithms"><h2>Balancing algorithms</h2>
            <h3 id="round-robin">Round robin and weighted round robin</h3>
            <p>Requests go to servers in turn. A long report export and a health ping count equally. Weighted round robin gives a larger share of requests to servers with more capacity.</p>
            <h3 id="least-connections">Least connections</h3>
            <p>Send the next request to the server with the fewest open connections. This works well when connection durations vary, as with WebSockets or file uploads.</p>
            <ConfigExample/>
            <h3>Consistent hashing</h3>
            <p>Hash a key, such as a user ID or session, onto a ring of servers so the same client keeps landing on the same backend. This is useful for local caches. <Link href="/academy#consistent-hashing">Find Consistent Hashing in the Academy.</Link></p>
            <div className={styles.note}><strong>Interview tip</strong><p>When you draw a balancer, explain how it stays up. Consider two instances behind a floating IP or a managed service across availability zones.</p></div>
          </section>
          <section id="health"><h2>Health checks</h2>
            <p>Active checks poll an endpoint like <code>/healthz</code> every few seconds. Passive checks watch real traffic for errors. Keep the health endpoint shallow. If it queries the database, one slow database can mark every server unhealthy at once.</p>
            <div className={styles.warning}><strong>Cascading failure</strong><p>Removing servers shifts their load to the rest, which can then fail their checks too. Cap how many servers can be ejected at once.</p></div>
          </section>
        </LessonArticleCards>
        <section id="tradeoffs"><h2>Advantages and disadvantages</h2>
          <div className={styles.pair}>
            <div><h3>Advantages</h3><ul><li>Horizontal scale without client changes</li><li>Zero-downtime deploys via draining</li><li>Central place for TLS and rate limits</li></ul></div>
            <div><h3>Disadvantages</h3><ul><li>Another hop of latency</li><li>Can become a single point of failure</li><li>Sticky sessions can spread load unevenly</li></ul></div>
          </div>
        </section>
        <section id="real-world"><h2>Real-world applications</h2><p>Google’s Maglev balances at L4 with consistent hashing across commodity machines. Netflix’s Zuul is an example of application-layer routing. On AWS, an ALB can handle HTTP traffic while an NLB handles raw TCP connections.</p></section>
        <section id="mistakes"><h2>Common mistakes</h2><ol className={styles.mistakes}>
          <li>Storing sessions in server memory, then relying on sticky sessions.</li>
          <li>Running deep health checks that fail when a shared dependency is slow.</li>
          <li>Forgetting connection draining, so deploys drop in-flight requests.</li>
        </ol><a className={styles.textLink} href="#interview">Review interview questions ↓</a></section>
        <InterviewQuestions compact questions={questions} />
        <section className={styles.prompts}><h2>Ask ORB about load balancing</h2>
          <div><OrbPrompt prompt="Explain load balancing to me as a beginner.">Explain like I’m a beginner</OrbPrompt>
            <OrbPrompt prompt="Compare L4 and L7 load balancing. When should I choose each one?">Compare L4 and L7</OrbPrompt>
            <OrbPrompt prompt="Give me a system design interview question about load balancing.">Give me an interview question</OrbPrompt></div>
        </section>
        <nav className={hero.actions} aria-label="Continue learning">
          <Link href="/academy">Back to the Academy <NavSymbol name="arrow"/></Link>
          <Link href="/learning-paths/beginner-to-advanced">Back to the learning path <NavSymbol name="arrow"/></Link>
        </nav>
      </article>
    </div>
  </LessonOrbProvider></HomeChatbot></div></Shell>;
}
