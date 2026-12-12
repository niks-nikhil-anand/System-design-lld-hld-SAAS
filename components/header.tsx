"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const links = [
  ["System Design", "/academy"],
  ["Algorithm", "/algorithms"],
  ["Companies", "/companies"],
  ["Playground", "/playground"],
  ["Blogs", "/blog"],
] as const;

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    document.addEventListener("keydown", closeOnEscape);
    document.body.classList.add("mobile-menu-open");
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.classList.remove("mobile-menu-open");
    };
  }, [menuOpen]);

  return <>
    <header className="topbar">
      <Link className="brand" href="/" onClick={closeMenu}><span className="brand-mark">S</span>stratum</Link>
      <nav className="nav-links" aria-label="Main navigation">
        {links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
      </nav>
      <div className="nav-right"><span className="nav-muted">⌕ <span>Search</span></span><Link className="nav-login" href="/academy">Sign in</Link><Link className="button button-small" href="/learning-paths">Start learning <span>↗</span></Link></div>
      <button className="nav-toggle" type="button" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen((open) => !open)}>
        <span/><span/>
      </button>
    </header>
    <button className={`mobile-nav-backdrop${menuOpen ? " is-open" : ""}`} type="button" aria-label="Close navigation menu" tabIndex={menuOpen ? 0 : -1} onClick={closeMenu}/>
    <nav id="mobile-navigation" className={`mobile-nav${menuOpen ? " is-open" : ""}`} aria-label="Mobile navigation" aria-hidden={!menuOpen}>
      <div className="mobile-nav-heading"><span>MENU</span><button type="button" onClick={closeMenu} aria-label="Close navigation menu">×</button></div>
      {links.map(([label, href]) => <Link key={href} href={href} onClick={closeMenu}>{label}<span>↗</span></Link>)}
      <div className="mobile-nav-actions"><Link href="/academy" onClick={closeMenu}>Sign in</Link><Link className="button button-small" href="/learning-paths" onClick={closeMenu}>Start learning <span>↗</span></Link></div>
    </nav>
  </>;
}
