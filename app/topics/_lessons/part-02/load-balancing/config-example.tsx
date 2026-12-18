"use client";

import { useState } from "react";
import styles from "./lesson.module.css";

const config = `upstream app_pool {
    least_conn;  # pick the least-busy server
    server 10.0.1.11:8080 weight=3;
    server 10.0.1.12:8080;
    server 10.0.1.13:8080 max_fails=3 fail_timeout=30s;
}

server {
    listen 443 ssl;
    location /api/ { proxy_pass http://app_pool; }
}`;

export function ConfigExample() {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(config);
      setStatus("Copied");
    } catch {
      setStatus("Select the code to copy it manually.");
    }
  }
  return <div className={styles.code}>
    <div className={styles.toolbar}><span>nginx.conf</span><span role="status">{status}</span><button type="button" onClick={copy}>Copy</button></div>
    <pre tabIndex={0} aria-label="NGINX configuration"><code>{config}</code></pre>
  </div>;
}
