import { HeroSocialLinks } from "@/components/hero-social-links";
import { site } from "@/data/site";
import type { Metadata } from "next";
import Link from "next/link";
import journal from "@/components/blog-listing.module.css";
import hero from "@/components/home-hero.module.css";
import { HomeChatbot, OrbPrompt } from "@/components/home-chatbot";
import { NavSymbol } from "@/components/nav-symbol";
import { Shell } from "@/components/site";
import { CopyArticleLink } from "./copy-article-link";
import styles from "./article.module.css";

export const metadata: Metadata = { title: "The transactional outbox, without the hand-waving" };

const sections = [
  ["problem", "The problem"], ["pattern", "The pattern"], ["relay", "Polling vs CDC"],
  ["edges", "Edge cases"], ["takeaways", "Takeaways"],
];

function ArticleContents() {
  const links = <nav aria-label="Article sections">{sections.map(([id, label]) =>
    <a key={id} href={`#${id}`}>{label}</a>)}</nav>;
  return <aside className={styles.contents}>
    <div className={styles.desktop}><h2>In this article</h2>{links}</div>
    <details className={styles.mobile}><summary>In this article</summary>{links}</details>
  </aside>;
}

function OutboxDiagram() {
  return <figure className={styles.diagram}>
    <figcaption>The transactional outbox flow</figcaption>
    <ol className={styles.flow}>
      <li><NavSymbol name="server"/><strong>Application</strong><small>Confirm an order</small></li>
      <li className={styles.transaction}><NavSymbol name="database"/><strong>Database transaction</strong>
        <div><code>orders</code><code>outbox_events</code></div><small>Commit together</small>
      </li>
      <li><NavSymbol name="network"/><strong>Relay</strong><small>Read committed events</small></li>
      <li><NavSymbol name="layers"/><strong>Message broker</strong><small>Receive published events</small></li>
    </ol>
    <OrbPrompt prompt="Walk me through the transactional outbox diagram. Which writes commit together, when does the relay publish, and why might the broker receive the same event twice?">Explain this diagram</OrbPrompt>
  </figure>;
}

export default function Article() {
  return <Shell><div className={`journal-page ${journal.page}`}><HomeChatbot>
    <section className={hero.hero} aria-labelledby="article-title">
      <div className={hero.wrap}>
        <nav className={journal.crumbs} aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/blog">Journal</Link><span aria-hidden="true">/</span><span aria-current="page">Transactional outbox</span></nav>
        <div className={hero.layout}>
          <div className={hero.copy}>
            <span className={hero.eyebrow}>Architecture</span>
            <h1 id="article-title">The transactional outbox, <em>without the hand-waving</em></h1>
            <p>A reliable way to keep your database and message broker in sync — with one durable write and a relay that expects the real world.</p>
            <div className={styles.byline}>{site.name} Editorial <span>·</span> 8 min read <span>·</span> <time dateTime="2025-10-14">Oct 14, 2025</time></div>
            <CopyArticleLink/>
            <HeroSocialLinks/>
          </div>
          <OutboxDiagram/>
        </div>
      </div>
    </section>

    <div className={styles.layout}>
      <ArticleContents/>
      <article className={styles.prose} aria-labelledby="article-title">
        <div>
          <p>Your service writes an order to a database and publishes an event to a message broker. Two systems, two writes. What happens when only one succeeds?</p>
          <div className={styles.callout}><strong>The short version</strong><p>Write the business change and its event in the same database transaction. A separate relay publishes those durable events to the broker.</p></div>
        </div>
        <section id="problem"><h2>The problem with two writes</h2>
          <p>Imagine the order write succeeds, but the process crashes before publishing the event. Your database says the order exists. Downstream consumers never hear about it.</p>
          <p>Reverse the order and the broker can receive an event for a transaction that later rolls back. The dual-write problem is a small gap with large consequences.</p>
          <ol className={styles.failure} aria-label="Failure sequence"><li>Order committed</li><li>Process crashed</li><li>Event never sent</li></ol>
        </section>
        <section id="pattern"><h2>The pattern</h2>
          <p>Store an outbox row in the same transaction as the business change. Because both records share one database transaction, they either commit together or roll back together.</p>
          <pre tabIndex={0} aria-label="SQL example of a transactional outbox"><code>{`BEGIN TRANSACTION;
  INSERT INTO orders (id, status)
  VALUES ('ord_42', 'confirmed');

  INSERT INTO outbox_events (id, type, payload)
  VALUES ('evt_91', 'OrderConfirmed', '{"order_id":"ord_42"}');
COMMIT;`}</code></pre>
          <p>A relay process reads pending rows, publishes them, and marks them delivered. Consumers should be idempotent because delivery is typically at least once.</p>
        </section>
        <section id="relay"><h2>Polling vs change data capture</h2>
          <div className={styles.pair}>
            <div><h3>Polling publisher</h3><p>Simple to operate. The relay periodically queries for unpublished rows. Tune the interval to balance latency and database load.</p></div>
            <div><h3>Change data capture</h3><p>Reads the database log as changes happen. Lower polling overhead, with more infrastructure and operational complexity.</p></div>
          </div>
        </section>
        <section id="edges"><h2>Edge cases that bite</h2>
          <h3>Ordering</h3><p>Concurrent relays can publish related events out of order. Partition work by aggregate key when order matters.</p>
          <h3>Poison messages</h3><p>A message that always fails can block progress. Use bounded retries, alerting, and a dead-letter path for inspection.</p>
          <h3>Cleanup</h3><p>Outbox tables grow continuously. Define retention rules and keep enough history to investigate delivery issues.</p>
        </section>
        <section id="takeaways" className={styles.takeaways}><h2>Keep the write atomic.</h2>
          <ul><li>Save the business record and event in one database transaction.</li><li>Expect duplicate delivery and make consumers idempotent.</li><li>Choose a relay strategy that matches your latency and operational needs.</li><li>Track lag, retries, and dead-lettered events.</li></ul>
        </section>
        <nav className={styles.related} aria-label="Related reading">
          <Link href="/blog#idempotency-keys">Preview: Idempotency keys, explained with a payment retry <NavSymbol name="arrow"/></Link>
          <Link href="/blog">Browse all articles <NavSymbol name="arrow"/></Link>
        </nav>
      </article>
    </div>
  </HomeChatbot></div></Shell>;
}
