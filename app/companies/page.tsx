import type { Metadata } from "next";
import { Shell } from "@/components/site";
import CompanyDirectory from "@/components/company-directory";

export const metadata: Metadata = { title: "Companies" };

export default function CompaniesPage() {
  return <Shell><CompanyDirectory /></Shell>;
}
