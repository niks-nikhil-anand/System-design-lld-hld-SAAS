import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell } from "@/components/site";
import { curriculumParts } from "@/data/system-design-curriculum";
import { NavSymbol } from "@/components/nav-symbol";
import Link from "next/link";
import hero from "@/components/home-hero.module.css";
import styles from "./topic.module.css";

const lessons = curriculumParts.flatMap(part => part.lessons.map(([title]) => ({ title })));
const slugFor = (title: string) => title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const lessonBySlug = new Map(lessons.map(lesson => [slugFor(lesson.title), lesson]));

export function generateStaticParams() {
  return lessons.filter(lesson => slugFor(lesson.title) !== "load-balancing").map(lesson => ({ slug: slugFor(lesson.title) }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const lesson = lessonBySlug.get(slug);
  if (!lesson || slug === "load-balancing") return {};
  return {
    title: `${lesson.title} | System Design Academy`,
    description: `Explore the ${lesson.title} lesson in the System Design Academy. This lesson page is being prepared.`,
    alternates: { canonical: `/topics/${slug}` },
    openGraph: { title: `${lesson.title} | System Design Academy`, description: `System Design Academy lesson page for ${lesson.title}.` },
  };
}

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!lessonBySlug.has(slug) || slug === "load-balancing") notFound();

  return <Shell>
    <div className={`lesson-page ${styles.page}`}>
      <section className={hero.hero} aria-labelledby="topic-placeholder-title">
        <div className={hero.wrap}>
          <nav className={styles.crumbs} aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span>
            <Link href="/academy">System Design Academy</Link><span aria-hidden="true">/</span>
            <span aria-current="page">{lessonBySlug.get(slug)?.title}</span>
          </nav>
          <div className={hero.layout}>
            <div className={hero.copy}>
              <span className={hero.eyebrow}>System Design Academy</span>
              <h1 id="topic-placeholder-title">Lesson page <em>coming soon</em></h1>
              <p>This topic page is being prepared. Lesson content will be added later.</p>
              <div className={hero.actions}>
                <Link href="/academy">Back to the Academy <NavSymbol name="arrow" /></Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </Shell>;
}
