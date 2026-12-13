import type { Metadata } from "next";
import { Shell } from "@/components/site";
import BlogListing from "@/components/blog-listing";

export const metadata: Metadata = { title: "Blogs" };

export default function Blog() {
  return <Shell><BlogListing/></Shell>;
}
