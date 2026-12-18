import type { Metadata } from "next";
import LoadBalancingLesson from "../_lessons/part-02/load-balancing/lesson";

export const metadata: Metadata = { title: "Load Balancing" };

export default function LoadBalancingPage() {
  return <LoadBalancingLesson />;
}
