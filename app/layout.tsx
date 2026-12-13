import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { site } from "@/data/site";
import "./globals.css";
const geist=Geist({variable:"--font-geist-sans",subsets:["latin"]});
const mono=Geist_Mono({variable:"--font-geist-mono",subsets:["latin"]});
export const metadata: Metadata = {
  metadataBase: new URL(site.origin),
  title: { default: site.name, template: `%s — ${site.name}` },
  applicationName: site.name,
  description: site.description,
  category: site.category,
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    siteName: site.name,
    url: "./",
    description: `${site.motto} ${site.description}`,
  },
  twitter: { card: "summary" },
};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" data-scroll-behavior="smooth" className={`${geist.variable} ${mono.variable}`}><body id="stratum-page-top">{children}</body></html>}
