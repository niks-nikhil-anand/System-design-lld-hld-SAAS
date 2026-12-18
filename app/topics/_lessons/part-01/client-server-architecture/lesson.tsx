import type { AcademyTopic, TopicSlug } from "@/data/system-design-curriculum";
import { HomeChatbot } from "@/components/home-chatbot";
import { clientServerOrbLesson } from "@/data/orb-lessons";
import InterviewQuestions from "../../interview-questions";
import LessonContents from "../../lesson-contents";
import LessonOrb, { LessonOrbProvider } from "../../lesson-orb";
import SuggestedTopics from "../../suggested-topics";
import { TopicBreadcrumb } from "../../topic-breadcrumb";
import TopicReels from "../../topic-reels";
import styles from "../../lesson.module.css";
import Article from "./article";
import { reels } from "./media";
import { questions } from "./questions";
import RequestResponse from "./request-response";

const sections = [
  ["request-journey", "Request-response simulator"],
  ["client-server-orb", "Ask ORB"],
  ["article", "Client-server architecture"],
  ["roles", "Clients, servers, and storage"],
  ["request-response", "The request-response lifecycle"],
  ["state", "State and sessions"],
  ["scaling", "Scaling the server tier"],
  ["failures", "Failures, retries, and debugging"],
  ["reels", "Topic reels"],
  ["interview", "Interview questions"],
  ["suggested", "Suggested topics"],
] as const;

const suggested = ["how-the-internet-works", "api-fundamentals", "load-balancing"] satisfies TopicSlug[];

export default function ClientServerLesson({ topic }: { topic: AcademyTopic }) {
  return <div className={`lesson-page ${styles.page}`}><LessonOrbProvider lessonId={clientServerOrbLesson.id}>
    <div className={styles.hero}>
      <div className={styles.wrap}>
        <TopicBreadcrumb topic={topic} />
        <header className={styles.intro}>
          <h1>{topic.title}</h1>
          <p>Follow a reading-list app from browser to API to database. See what the browser sends, what the server decides, and how the response changes what the user sees.</p>
        </header>
        <RequestResponse />
        <LessonOrb guideId="client-server-orb" title="Ask ORB about the reading-list request"
          description="Walk through a reading-list request, compare a read and a write, or ask how the client handles a failed response." />
        <HomeChatbot />
      </div>
    </div>

    <div className={`${styles.wrap} ${styles.readingLayout}`}>
      <LessonContents sections={sections} />
      <div>
        <Article />
        <TopicReels reels={reels} description="Short videos on request methods and response status codes." />
        <InterviewQuestions questions={questions} />
        <SuggestedTopics slugs={suggested} />
      </div>
    </div>
  </LessonOrbProvider></div>;
}
