import Link from "next/link";
import type { ReactNode } from "react";
import { Header } from "./header";
export function Footer(){
  const year = 2026;
  return <footer className="footer">
    <div className="footer-main">
      <div className="footer-about">
        <Link className="brand" href="/"><span className="brand-mark">S</span>stratum</Link>
        <p>Understand the systems behind the software. Learn architecture, practice problem solving, and prepare for engineering interviews.</p>
        <span className="footer-note"><i/> Built for curious engineers</span>
      </div>
      <nav className="footer-nav" aria-label="Footer navigation">
        <div className="footer-column"><h2>Explore</h2><Link href="/academy">System Design</Link><Link href="/algorithms">Algorithms</Link><Link href="/companies">Companies</Link><Link href="/playground">Playground</Link></div>
        <div className="footer-column"><h2>Learn</h2><Link href="/learning-paths">Learning paths</Link><Link href="/topics/load-balancing">Load balancing</Link><Link href="/blog">Engineering blog</Link><Link href="/reels">Reels</Link><Link href="/academy">All topics</Link></div>
        <div className="footer-column"><h2>Get started</h2><Link href="/academy">Browse the academy <span>↗</span></Link><Link href="/playground">Build an architecture <span>↗</span></Link><Link href="/learning-paths">Choose a learning path <span>↗</span></Link></div>
      </nav>
    </div>
    <div className="footer-bottom"><span>© {year} Stratum. All rights reserved.</span><span>System design, made understandable.</span><Link href="/">Back to top ↑</Link></div>
  </footer>;
}
export function Shell({children}:{children:ReactNode}){return <><Header/><main>{children}</main><Footer/></>}
export function Eyebrow({children}:{children:ReactNode}){return <div className="eyebrow"><span className="eyebrow-dot"/>{children}</div>}
export function SectionHeading({eyebrow,title,copy,href,link}:{eyebrow:string;title:string;copy?:string;href?:string;link?:string}){return <div className="section-heading"><div><Eyebrow>{eyebrow}</Eyebrow><h2>{title}</h2>{copy&&<p>{copy}</p>}</div>{href&&<Link className="text-link" href={href}>{link||"Explore all"} <span>↗</span></Link>}</div>}
export function Arrow(){return <span className="arrow">↗</span>}
export function Card({children,className=""}:{children:ReactNode;className?:string}){return <div className={`card ${className}`}>{children}</div>}
export function ButtonLink({href,children,secondary=false}:{href:string;children:ReactNode;secondary?:boolean}){return <Link className={`button ${secondary?"button-secondary":""}`} href={href}>{children}<span>↗</span></Link>}
export function Metric({value,label}:{value:string;label:string}){return <div className="metric"><strong>{value}</strong><span>{label}</span></div>}
