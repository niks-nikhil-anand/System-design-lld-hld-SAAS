import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Shell } from "@/components/site";
import { NavSymbol } from "@/components/nav-symbol";
import { academyTopics, type AcademyTopic } from "@/data/system-design-curriculum";
import hero from "@/components/home-hero.module.css";
import { getTopicLesson } from "../_lessons/registry";
import { TopicBreadcrumb } from "../_lessons/topic-breadcrumb";
import styles from "./topic.module.css";

const dynamicTopics = academyTopics.filter(topic => topic.slug !== "load-balancing");
const topicBySlug = new Map<string, AcademyTopic>(dynamicTopics.map(topic => [topic.slug, topic]));

type TopicPageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return dynamicTopics.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: TopicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const topic = topicBySlug.get(slug);
  if (!topic) return {};

  const lesson = getTopicLesson(topic.slug);
  const title = `${topic.title} | System Design Academy`;
  const description = lesson?.description ??
    `Explore the ${topic.title} lesson in the System Design Academy. This lesson page is being prepared.`;
  return {
    title,
    description,
    alternates: { canonical: `/topics/${slug}` },
    openGraph: { title, description: lesson?.description ?? `System Design Academy lesson page for ${topic.title}.` },
  };
}

export default async function TopicPage({ params }: TopicPageProps) {
  const { slug } = await params;
  const topic = topicBySlug.get(slug);
  if (!topic) notFound();

  const lesson = getTopicLesson(topic.slug);
  if (lesson) {
    const { default: Lesson } = await lesson.load();
    return <Shell><Lesson topic={topic} /></Shell>;
  }

  return <Shell>
    <div className={`lesson-page ${styles.page}`}>
      <section className={hero.hero} aria-labelledby="topic-placeholder-title">
        <div className={hero.wrap}>
          <TopicBreadcrumb topic={topic} />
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
