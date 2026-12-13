"use client";

import { useState } from "react";
import styles from "./article.module.css";

export function CopyArticleLink() {
  const [message, setMessage] = useState("");

  async function copyLink() {
    const url = new URL(window.location.pathname, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied");
    } catch {
      setMessage("Copy this page’s address from your browser.");
    }
  }

  return <div className={styles.share}>
    <button type="button" onClick={copyLink}>Copy article link</button>
    <span role="status">{message}</span>
  </div>;
}
