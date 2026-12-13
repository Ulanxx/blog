const paths = {
  bookmark: "M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  back: "M20 12H4m7 7-7-7 7-7",
  search: "M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 0 0 15 0Zm-2 5.5 5 5",
  rss: "M4 4a16 16 0 0 1 16 16M4 11a9 9 0 0 1 9 9M6 19a1 1 0 1 1-2 0 1 1 0 0 1 2 0",
  close: "M6 6l12 12M6 18 18 6",
  book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  play: "M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0M10 8.5v7l5-3.5z",
  paper: "M5 20h14a2 2 0 0 0 2-2V4H7v14a2 2 0 1 1-4 0V8h4m4 0h6m-6 4h6m-6 4h3",
  copy: "M9 8h11v13H9zM15 5V3H4v13h2",
  check: "M4 12l5 5L20 6",
  up: "M12 21V3m-7 7 7-7 7 7",
};
export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
