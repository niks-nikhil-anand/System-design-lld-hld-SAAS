"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { activeSection, homeAnnouncement, learningPath, navigation } from "@/data/navigation";
import { NavSearch } from "./nav-search";
import { NavSymbol, StratumMark } from "./nav-symbol";
import styles from "./header.module.css";

function Navigation({ path, close }: { path: string; close?: () => void }) {
  const active = activeSection(path);
  return <nav aria-label={close ? "Mobile navigation" : "Main navigation"} className={styles.nav}>
    {navigation.map(({ href, label, icon }) => <Link key={href} href={href} onClick={close}
      aria-current={active === href ? (path === href ? "page" : "location") : undefined}>
      <NavSymbol name={icon}/>{label}
    </Link>)}
  </nav>;
}
function StartLearning({ close }: { close?: () => void }) {
  return <Link href={learningPath} onClick={close} className={styles.cta}>Start Learning <NavSymbol name="arrow"/></Link>;
}

export function Header() {
  const path = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  useEffect(() => {
    if (!open) return;
    const media = matchMedia("(min-width: 1061px)");
    const onResize = () => { if (media.matches) drawer.current?.close(); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    media.addEventListener("change", onResize);
    return () => { document.body.style.overflow = overflow; media.removeEventListener("change", onResize); };
  }, [open]);
  const close = () => drawer.current?.close();
  return <>
    <header className={styles.header} data-scrolled={scrolled} data-accent-cta={path === "/" || path === "/academy" || path === "/algorithms" || path === "/companies" || path === "/playground" || path === "/blog"}>
      <div className={styles.bar}>
        <Link href="/" className={styles.brand} aria-label="Stratum home"><StratumMark/>Stratum</Link>
        <div className={styles.desktop}><Navigation path={path}/></div>
        <div className={styles.actions}><NavSearch key={path}/><StartLearning/>
          <button className={styles.toggle} aria-label="Open navigation menu" aria-haspopup="dialog" aria-expanded={open} aria-controls="navigation-drawer"
            onClick={() => { drawer.current?.showModal(); setOpen(true); }}><NavSymbol name="menu"/></button>
        </div>
      </div>
      <dialog ref={drawer} id="navigation-drawer" className={styles.drawer} aria-labelledby="nav-menu-heading"
        onClose={() => setOpen(false)} onClick={e => {
          if (e.target === drawer.current && e.clientX < drawer.current.getBoundingClientRect().left) close();
        }}>
        <div className={styles.drawerHead}><strong id="nav-menu-heading">Navigation</strong><button aria-label="Close menu" onClick={close}><NavSymbol name="close"/></button></div>
        <Navigation path={path} close={close}/><StartLearning close={close}/>
      </dialog>
    </header>
    {path === "/" && homeAnnouncement.enabled && <Link href={homeAnnouncement.href} className={styles.announcement}>
      <b>New</b><span>{homeAnnouncement.text}</span><NavSymbol name="arrow"/>
    </Link>}
  </>;
}
