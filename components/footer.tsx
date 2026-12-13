import Link from "next/link";
import { StratumMark } from "./nav-symbol";
import styles from "./footer.module.css";

const columns = [
  { title: "Explore", links: [["System Design", "/academy"], ["Algorithms", "/algorithms"], ["Companies", "/companies"], ["Playground", "/playground"]] },
  { title: "Learn", links: [["Learning paths", "/learning-paths"], ["Load balancing", "/topics/load-balancing"], ["Engineering blog", "/blog"], ["Reels", "/reels"], ["All topics", "/academy"]] },
  { title: "Get started", links: [["Browse the Academy", "/academy"], ["Build an architecture", "/playground"], ["Choose a learning path", "/learning-paths"]] },
] as const;

export function Footer() {
  return <footer className={styles.footer}>
    <div className={styles.inner}>
      <div className={styles.main}>
        <div className={styles.about}>
          <Link className={styles.brand} href="/"><StratumMark/>Stratum</Link>
          <p>Understand the systems behind the software. Learn architecture, practice problem solving, and prepare for engineering interviews.</p>
          <small><i aria-hidden="true"/>Built for curious engineers</small>
        </div>
        {columns.map(({ title, links }) => <nav aria-label={title + " footer links"} key={title} className={styles.column}>
          <h2>{title}</h2>
          {links.map(([label, href]) => <Link key={label} href={href}>{label}{title === "Get started" && <span aria-hidden="true">↗</span>}</Link>)}
        </nav>)}
      </div>
      <div className={styles.bottom}>
        <span>© 2026 Stratum. All rights reserved.</span>
        <span>System design, made understandable.</span>
        <a href="#stratum-page-top">Back to top <span aria-hidden="true">↑</span></a>
      </div>
    </div>
  </footer>;
}
