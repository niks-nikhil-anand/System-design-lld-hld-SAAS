import Image from "next/image";

const symbols = {
  home: "m2 10 10-8 10 8 M5 9v12h5v-7h4v7h5V9",
  layers: "m2 7 10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5",
  code: "m7 7-5 5 5 5m10-10 5 5-5 5m-4-14-3 18",
  network: "M9 2h6v6H9zM2 16h6v6H2zm14 0h6v6h-6zM12 8v4m-7 4v-4h14v4",
  cluster: "M9 2h6v5H9zM2 16h6v5H2zm14 0h6v5h-6zM10 7l-4 9m8-9 4 9M8 19h8",
  database: "M3 6c0-5 18-5 18 0s-18 5-18 0zm0 0v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0",
  server: "M3 3h18v7H3zm0 11h18v7H3zM6 6.5h.1M6 17.5h.1M10 6.5h7m-7 11h7",
  blocks: "M9 3h6v6H9zm-7 12h6v6H2zm14 0h6v6h-6zM12 9v3H5v3m7-3h7v3",
  building: "M3 21h18M5 21V5l9-3v19m1-14h4v14M8 7v1m3-2v1m-3 4v1m3-2v1m-3 4v1",
  canvas: "M3 4h6v6H3zM15 14h6v6h-6zM9 7h9v7",
  book: "M4 3h14a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2zm0 15h16M8 7h8M8 11h6",
  play: "m6 3 15 9-15 9z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6",
  menu: "M3 8h18M3 16h18",
  close: "m6 6 12 12M18 6 6 18",
  arrow: "M3 12h17m-6-6 6 6-6 6",
};
export function NavSymbol({ name }: { name: keyof typeof symbols }) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={symbols[name]}/></svg>;
}

export function StratumMark() {
  return (
    <Image
      src="/logo-official/logo.png"
      width={32}
      height={32}
      alt=""
      style={{ objectFit: "contain" }}
    />
  );
}
