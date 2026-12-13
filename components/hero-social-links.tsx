import Image from "next/image";
import { site } from "@/data/site";
import { NavSymbol } from "./nav-symbol";
import styles from "./home-hero.module.css";

const channels = [
  {
    name: "YouTube Shorts",
    label: "YouTube",
    subtitle: "Watch Tutorials",
    href: "https://youtube.com/@system-design-space?si=-qdWx3rx8dwFRn7S",
    icon: "/logo/icons8-youtube-shorts-48.png",
  },
  {
    name: "Instagram Reels",
    label: "Reels",
    subtitle: "Quick Tips",
    href: "https://www.instagram.com/system_design_space?fqnt=bms0d3Vhd3NwMDk=",
    icon: "/logo/icons8-instagram-reels-50.png",
  },
];

export function HeroSocialLinks() {
  return <nav className={styles.socialLinks} aria-label={`${site.name} social channels`}>
    {channels.map(({ name, label, subtitle, href, icon }) => <a key={name} href={href} target="_blank" rel="noopener noreferrer"
      aria-label={`${name} — ${subtitle} (opens in a new tab)`}>
      <Image src={icon} alt="" width={28} height={28} unoptimized/>
      <span className={styles.channelCopy}><strong>{label}</strong><small>{subtitle}</small></span>
      <NavSymbol name="arrow"/>
    </a>)}
  </nav>;
}
