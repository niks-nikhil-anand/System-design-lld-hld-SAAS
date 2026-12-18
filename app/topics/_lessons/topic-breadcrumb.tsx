import Link from "next/link";
import type { AcademyTopic } from "@/data/system-design-curriculum";
import styles from "../[slug]/topic.module.css";

export function TopicBreadcrumb({ topic }: { topic: AcademyTopic }) {
  return <nav className={styles.crumbs} aria-label="Breadcrumb">
    <Link href="/">Home</Link><span aria-hidden="true">/</span>
    <Link href="/academy">System Design Academy</Link><span aria-hidden="true">/</span>
    <Link href="/academy">{topic.part}</Link><span aria-hidden="true">/</span>
    <span aria-current="page">{topic.title}</span>
  </nav>;
}
