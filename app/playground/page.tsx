import "./playground.css";
import type { Metadata } from "next";
import { Shell } from "@/components/site";
import Playground from "@/components/playground";

export const metadata: Metadata = { title: "Playground" };

export default function PlaygroundPage() {
  return <Shell><Playground /></Shell>;
}
