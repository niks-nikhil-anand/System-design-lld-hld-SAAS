import "./algorithms.css";
import type { Metadata } from "next";
import { Shell } from "@/components/site";
import AlgorithmLab from "@/components/algorithm-lab";

export const metadata: Metadata = { title: "Algorithms" };

export default function AlgorithmsPage() {
  return <Shell><AlgorithmLab /></Shell>;
}
