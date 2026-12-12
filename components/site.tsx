import Link from "next/link";
import type { ReactNode } from "react";

export function Header() {
  return <header className="topbar"><Link className="brand" href="/"><span className="brand-mark">S</span>stratum</Link><nav className="nav-links"><Link href="/academy">System Design</Link><Link href="/#algorithms">Algorithm</Link><Link href="/#companies">Companies</Link><Link href="/playground">Playground</Link><Link href="/blog">Blogs</Link></nav><div className="nav-right"><span className="nav-muted">⌕ <span>Search</span></span><Link className="nav-login" href="/academy">Sign in</Link><Link className="button button-small" href="/learning-paths">Start learning <span>↗</span></Link></div></header>;
}
export function Footer(){return <footer className="footer"><div className="footer-top"><Link className="brand" href="/"><span className="brand-mark">S</span>stratum</Link><p>Understand the systems behind the software.</p><div className="footer-links"><Link href="/academy">Academy</Link><Link href="/learning-paths">Learning paths</Link><Link href="/blog">Journal</Link></div></div><div className="footer-bottom"><span>© 2025 Stratum</span><span>Built for curious engineers.</span><span>Terms　 Privacy</span></div></footer>}
export function Shell({children}:{children:ReactNode}){return <><Header/><main>{children}</main><Footer/></>}
export function Eyebrow({children}:{children:ReactNode}){return <div className="eyebrow"><span className="eyebrow-dot"/>{children}</div>}
export function SectionHeading({eyebrow,title,copy,href,link}:{eyebrow:string;title:string;copy?:string;href?:string;link?:string}){return <div className="section-heading"><div><Eyebrow>{eyebrow}</Eyebrow><h2>{title}</h2>{copy&&<p>{copy}</p>}</div>{href&&<Link className="text-link" href={href}>{link||"Explore all"} <span>↗</span></Link>}</div>}
export function Arrow(){return <span className="arrow">↗</span>}
export function Card({children,className=""}:{children:ReactNode;className?:string}){return <div className={`card ${className}`}>{children}</div>}
export function ButtonLink({href,children,secondary=false}:{href:string;children:ReactNode;secondary?:boolean}){return <Link className={`button ${secondary?"button-secondary":""}`} href={href}>{children}<span>↗</span></Link>}
export function Metric({value,label}:{value:string;label:string}){return <div className="metric"><strong>{value}</strong><span>{label}</span></div>}
