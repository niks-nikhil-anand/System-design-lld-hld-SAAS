"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

const categories = [
  ["All topics", "148"], ["Fundamentals", "18"], ["Scalability", "21"], ["Caching", "12"],
  ["Databases & Storage", "26"], ["Messaging & Streams", "14"], ["Reliability", "17"],
  ["Distributed Consensus", "11"], ["Architecture Styles", "13"], ["Case Studies", "16"],
];
const featured = [
  {level:"BEGINNER", title:"Load Balancing", copy:"L4 vs L7, algorithms, health checks and how to avoid making the balancer your new single point of failure.", meta:"22 min · 6 diagrams · quiz", type:"lb"},
  {level:"INTERMEDIATE", title:"Consistent Hashing", copy:"Why modulo hashing reshuffles everything, how rings and virtual nodes fix it, and where DynamoDB and Cassandra use it.", meta:"19 min · 5 diagrams · quiz", type:"hash"},
];
const groups = [
  {name:"Foundations", level:"BEGINNER", entries:[
    ["Client–Server & HTTP","Requests, status codes, keep-alive.","Fundamentals"],
    ["DNS & CDNs","Resolution, TTLs, edge caching.","Fundamentals"],
    ["Vertical vs Horizontal Scaling","When a bigger box stops working.","Scalability"],
    ["Load Balancing","L4/L7, algorithms, health checks.","Fundamentals"],
    ["Caching","Aside, through, back and eviction.","Caching"],
    ["Back-of-envelope Estimation","QPS, storage and bandwidth math.","Fundamentals"],
  ]},
  {name:"Data at scale", level:"INTERMEDIATE", entries:[
    ["Database Replication","Leader–follower, quorum, lag.","Databases & Storage"],
    ["Database Sharding","Range, hash, directory; hot keys.","Databases & Storage"],
    ["Message Queues","At-least-once, DLQs, ordering.","Messaging & Streams"],
    ["Rate Limiting","Token bucket, sliding window.","Scalability"],
    ["Consistent Hashing","Rings and virtual nodes.","Scalability"],
    ["Indexes & Query Plans","B-trees, LSM trees, EXPLAIN.","Databases & Storage"],
  ]},
  {name:"Distributed & architectural", level:"ADVANCED", entries:[
    ["CAP & PACELC","What you actually trade off.","Distributed Consensus"],
    ["Event-Driven Architecture","Choreography, sagas, outbox.","Architecture Styles"],
    ["Microservices","Boundaries, contracts, failure.","Architecture Styles"],
    ["Consensus: Raft & Paxos","Leaders, terms, logs.","Distributed Consensus"],
    ["Multi-region Active-Active","Conflict resolution, CRDTs.","Reliability"],
    ["Distributed Transactions","2PC, sagas, TCC.","Distributed Consensus"],
  ]},
];
const popular = [
  ["Design a URL Shortener","HLD · 18 min","EASY"],
  ["Design a Chat System (WhatsApp)","HLD · 34 min","HARD"],
  ["Design a News Feed (Instagram)","HLD · 27 min","MED"],
  ["Design a Ride-Hailing Service (Uber)","HLD · 33 min","HARD"],
];

function BalancerGraphic(){return <div className="academy-graphic balancer-graphic"><div className="balance-hub">Load Balancer</div><i className="balance-stem"/><i className="balance-branch"/><i className="balance-leg leg-a"/><i className="balance-leg leg-b"/><i className="balance-leg leg-c"/><span className="balance-server server-a">S1</span><span className="balance-server server-b">S2</span><span className="balance-server server-c">S3</span></div>}
function HashGraphic(){return <div className="academy-graphic hash-graphic"><div className="hash-ring"><span>A</span><span className="selected">B</span><span>C</span><span>D</span></div></div>}

export default function AcademyExplorer(){
  const [query,setQuery]=useState("");
  const [level,setLevel]=useState("All");
  const [category,setCategory]=useState("All topics");
  const normalized=query.trim().toLowerCase();
  const visibleFeatured=featured.filter(item=>(level==="All"||item.level.toLowerCase()===level.toLowerCase())&&(!normalized||`${item.title} ${item.copy}`.toLowerCase().includes(normalized)));
  const visibleGroups=useMemo(()=>groups.map(group=>({...group,entries:group.entries.filter(([title,copy,cat])=>(category==="All topics"||category===cat)&&(!normalized||`${title} ${copy}`.toLowerCase().includes(normalized)))})).filter(group=>group.entries.length),[category,normalized]);
  return <div className="academy-page">
    <section className="academy-hero"><div className="academy-wrap academy-hero-inner"><div className="academy-intro-copy"><div className="academy-crumbs"><Link href="/">Home</Link><span>/</span><span>System Design</span></div><h1>System Design Academy</h1><p>148 topics on how large systems stay fast, available and correct — each with diagrams, trade-off tables, interview questions and a matching playground challenge.</p></div><div className="academy-search-area"><label className="academy-search"><span aria-hidden="true">⌕</span><input aria-label="Search system design topics" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search topics — try “sharding” or “idempotency”"/><kbd>/</kbd></label><div className="academy-popular"><span>Popular:</span>{["CAP theorem","Rate limiting","Consistent hashing"].map(term=><button key={term} onClick={()=>setQuery(term)}>{term}</button>)}</div></div></div></section>
    <section className="academy-start"><div className="academy-wrap"><div className="academy-start-head"><h2>Start here</h2><div className="academy-segment" role="group" aria-label="Filter by experience level">{["All","Beginner","Intermediate","Advanced"].map(item=><button className={level===item?"active":""} onClick={()=>setLevel(item)} key={item}>{item}</button>)}</div></div><div className="academy-feature-grid">{visibleFeatured.map((item,index)=><Link href="/topics/load-balancing" className="academy-feature-card" key={item.title}>{index===0?<BalancerGraphic/>:<HashGraphic/>}<div className="academy-feature-copy"><span className={`academy-badge ${item.level.toLowerCase()}`}>{item.level}</span><h3>{item.title}</h3><p>{item.copy}</p><span className="academy-feature-meta">{item.meta}</span></div></Link>)}{visibleFeatured.length===0&&<p className="academy-empty">No featured topics match this search.</p>}</div></div></section>
    <section className="academy-catalog"><div className="academy-wrap academy-docs"><aside className="academy-sidebar"><div className="academy-sidebar-title">Categories</div>{categories.map(([name,count])=><button className={category===name?"selected":""} key={name} onClick={()=>setCategory(name)}><span>{name}</span><small>{count}</small></button>)}</aside><div className="academy-curriculum">{visibleGroups.length?visibleGroups.map(group=><section className="academy-topic-group" key={group.name}><div className="academy-group-heading"><div><span className={`academy-badge ${group.level.toLowerCase()}`}>{group.level}</span><h2>{group.name}</h2></div>{group.name==="Foundations"&&<span>Read in order</span>}</div><div className="academy-topic-cards">{group.entries.map(([title,copy],index)=><Link href="/topics/load-balancing" className={`academy-topic-card ${title==="Load Balancing"?"featured-topic":""}`} key={title}><span className="academy-topic-num">{String(index+1).padStart(2,"0")}</span><b>{title}</b><small>{copy}</small></Link>)}</div></section>):<p className="academy-empty">No topics match your filters. Try another category or search.</p>}</div></div></section>
    <section className="academy-related"><div className="academy-wrap academy-related-grid"><div><h2>Popular architecture guides</h2>{popular.map(([title,meta,diff])=><Link href="/topics/load-balancing" className="academy-popular-card" key={title}><span><b>{title}</b><small>{meta}</small></span><i className={diff.toLowerCase()}>{diff}</i></Link>)}</div><div><h2>Related learning paths</h2><Link href="/learning-paths/beginner-to-advanced" className="academy-path-card"><span>12 modules · 22 h</span><b>System Design: Beginner to Advanced</b><i className="academy-progress"><i/></i><small>3 of 12 modules opened on this device</small></Link><Link href="/learning-paths/beginner-to-advanced" className="academy-path-card"><span>10 modules · 20 h</span><b>Distributed Systems</b><small>Clocks, consensus, replication and failure detection.</small></Link></div></div></section>
    <Link href="/academy" className="academy-orb-fab"><i aria-hidden="true" />Ask ORB<kbd>⌘J</kbd></Link>
  </div>
}
