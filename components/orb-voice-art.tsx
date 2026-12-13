import type { CSSProperties } from "react";

const paths = {
  reset: "M8 3 4 7l4 4M4 7h7a8 8 0 1 1-8 9",
  expand: "M14 4h6v6m0-6-7 7M10 20H4v-6m0 6 7-7",
  restore: "M20 4l-6 6m0-6v6h6M4 20l6-6m-6 0h6v6",
  minimize: "M5 12h14",
  close: "m6 6 12 12M18 6 6 18",
  audio: "M2 12h.1M6 9v6m5-11v16m5-13v10m5-6v2",
  mic: "M9 10V6a3 3 0 0 1 6 0v4a3 3 0 0 1-6 0ZM5 10a7 7 0 0 0 14 0m-7 7v4m-3 0h6",
  muted: "m3 3 18 18M9 5a3 3 0 0 1 6 1v5M5 10a7 7 0 0 0 12 5m-5 2v4m-3 0h6",
  chat: "M4 3h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8l-6 4V5a2 2 0 0 1 2-2ZM7 11h.1M12 11h.1M17 11h.1",
  shield: "m12 2 8 3v6c0 5-4 8-8 11-4-3-8-6-8-11V5l8-3Zm-4 9 3 3 5-6",
};

export function OrbIcon({ name }: { name: keyof typeof paths | "stop" }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name === "stop" ? <rect x="4" y="4" width="16" height="16" rx="2" fill="currentColor" stroke="none"/> : <path d={paths[name]}/>}
  </svg>;
}

export function OrbScene() {
  return <div className="orb-scene" aria-hidden="true">
    <svg viewBox="0 0 940 410" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="orb-trail"><stop stopColor="#8118ee"/><stop offset=".48" stopColor="#34147b"/><stop offset="1" stopColor="#008cff"/></linearGradient>
        <filter id="orb-light" x="-250%" y="-250%" width="600%" height="600%">
          <feGaussianBlur stdDeviation="4"/><feMerge><feMergeNode/><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <g fill="none" stroke="url(#orb-trail)">
        <path d="M138 250C208 149 591 67 762 119C866 149 890 211 805 266C713 338 432 362 237 352C123 347 85 310 138 250Z" opacity=".62"/>
        <path d="M286 235C360 287 543 147 703 186C807 211 782 286 701 322C628 355 548 364 481 362" opacity=".5"/>
        {[151, 166, 184, 213].map((radius, i) => <circle key={radius} cx="474" cy="227" r={radius} opacity={[.8, .26, .12, .08][i]}/>)}
        <path d="M291 227h362" opacity=".38"/>
      </g>
      <g filter="url(#orb-light)" fill="#bb50ff">
        <circle cx="138" cy="250" r="3.1"/><circle cx="237" cy="352" r="3.5"/><circle cx="762" cy="119" r="3.2"/>
        <circle cx="805" cy="266" r="3.1" fill="#50dfff"/>
      </g>
    </svg>
    <div className="orb-voice-sphere"/>
  </div>;
}

const waveShape = [4,4,4,5,5,7,10,20,37,34,22,21,27,32,32,37,51,76,87,65,46,37,32,34,28,21,34,23,34,20,9,6,5,4,4,4];

export function VoiceWaveform({ level, active }: { level: number; active: boolean }) {
  return <div className="orb-signal" aria-hidden="true" style={{ "--amplitude": active ? .9 + level * .38 : .18 } as CSSProperties}>
    <svg viewBox="0 0 630 94" preserveAspectRatio="none">
      <defs><linearGradient id="orb-signal-color">
        <stop stopColor="#8731fa"/><stop offset=".24" stopColor="#a225eb"/><stop offset=".47" stopColor="#00bfff"/>
        <stop offset=".62" stopColor="#04e0ec"/><stop offset=".8" stopColor="#238cff"/><stop offset=".85" stopColor="#a435f5"/><stop offset="1" stopColor="#7044cc"/>
      </linearGradient></defs>
      <g stroke="url(#orb-signal-color)" strokeWidth="5" strokeLinecap="round">
        <path d={waveShape.map((height, i) => {
          const x = 4 + i * 622 / (waveShape.length - 1);
          return `M${x} ${47 - (height - 3.9) / 2}v${height - 3.9}`;
        }).join(" ")}/>
      </g>
    </svg>
  </div>;
}
