"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { searchPages } from "@/data/navigation";
import { NavSymbol } from "./nav-symbol";
import styles from "./header.module.css";

export function NavSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const words = query.trim().toLowerCase().split(/\s+/);
  const results = searchPages.filter(page => words.every(word =>
    (page.label + " " + page.terms).toLowerCase().includes(word)
  )).slice(0, 6);

  function close(restore = false) {
    setOpen(false);
    setQuery("");
    setSelected(0);
    if (restore) trigger.current?.focus();
  }
  function go(href: string) {
    close(true);
    router.push(href);
  }
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(root.current?.contains(document.activeElement));
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return <div ref={root} className={styles.search} onPointerEnter={e => {
    if (e.pointerType === "mouse") setOpen(true);
  }} onPointerLeave={() => {
    if (!root.current?.contains(document.activeElement)) close();
  }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
    <button ref={trigger} className={styles.iconButton} aria-label="Search Stratum" aria-expanded={open}
      onClick={() => { setOpen(true); requestAnimationFrame(() => input.current?.focus()); }}>
      <NavSymbol name="search"/><span className={styles.searchLabel}>Search</span>
    </button>
    {open && <div className={styles.searchBridge}><div className={styles.panel}>
      <div className={styles.field}><NavSymbol name="search"/>
        <input ref={input} role="combobox" aria-label="Search pages and topics" aria-expanded="true"
          aria-autocomplete="list" aria-controls="nav-results" aria-activedescendant={results.length ? "nav-option-" + selected : undefined}
          placeholder="Search pages and topics…" value={query}
          onChange={e => { setQuery(e.target.value); setSelected(0); }}
          onKeyDown={e => {
            if (!results.length) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setSelected(i => (i + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length);
            } else if (e.key === "Enter") { e.preventDefault(); go(results[selected].href); }
          }}/>
        {query && <button aria-label="Clear search" onClick={() => { setQuery(""); setSelected(0); input.current?.focus(); }}><NavSymbol name="close"/></button>}
      </div>
      <small className={styles.caption}>{query.trim() ? "Results" : "Suggested pages"}</small>
      <ul id="nav-results" role="listbox" aria-label="Page results" className={styles.results}>
        {results.map((page, i) => <li key={page.href} id={"nav-option-" + i} role="option" aria-selected={i === selected}
          onPointerMove={() => setSelected(i)} onMouseDown={e => e.preventDefault()} onClick={() => go(page.href)}>
          {page.label}<NavSymbol name="arrow"/>
        </li>)}
      </ul>
      {!results.length && <p role="status">No matching pages. Try “algorithms” or “load balancing”.</p>}
    </div></div>}
  </div>;
}
