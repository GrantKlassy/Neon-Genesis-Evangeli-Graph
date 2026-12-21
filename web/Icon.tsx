const paths = {
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  close: "M5 5l14 14M5 19 19 5",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  fit: "M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5",
  external: "M6 18 18 6M7 6h11v11",
  orbit: "M4 7a9 9 0 1 1-1 8m1-13v6h6",
  mouse: "M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0ZM12 6v4",
  pointer: "m4 3 6.5 18 2.7-7.8L21 10.5Z",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  back: "M20 12H4m6-6-6 6 6 6",
  mutual: "M3 12h18M8 7l-5 5 5 5m8-10 5 5-5 5",
  down: "m6 9 6 6 6-6",
};

export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}
