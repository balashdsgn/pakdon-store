import { figmaIcons } from "./FigmaIcons";

const strokes: Record<string, string> = {
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 10v7m0-10v.1",
  filter:
    "M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z",
  sort: "M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4",
  share: "M12 15V3m-4 4 4-4 4 4M6 10H4v10h16V10h-2",
  chat: "M4 3.5h16c.8 0 1.5.7 1.5 1.5v11c0 .8-.7 1.5-1.5 1.5H9L4 21v-3.5H3.5A1.5 1.5 0 0 1 2 16V5c0-.8.8-1.5 2-1.5ZM7 8h10M7 12h7",
  file: "M5 2h10l4 4v16H5zM14 2v5h5M8 11h8m-8 4h8",

  check: "m4.5 12 5 5 10-10",
  phone:
    "M5 3.5h3l2 5-2.2 1.8a13 13 0 0 0 5.9 5.9l1.8-2.2 5 2v3c0 1-1 1.7-2 1.6C10 20 4 14 3.4 5.5c0-1 .6-2 1.6-2Z",
  down: "m5.5 9 6.5 6.5L18.5 9",
  chevron: "m9 6 6 6-6 6",
  right: "M4 12h16m-7-7 7 7-7 7",
  left: "M20 12H4m7-7-7 7 7 7",
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
  close: "m6 6 12 12M18 6 6 18",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6",
  menu: "M3 6h18M3 12h18M3 18h18",
  user: "M16.5 7.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM3.5 21c0-4.2 3.8-7 8.5-7s8.5 2.8 8.5 7",
  trash: "M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7",
  cart: "M2 3h3l2.2 11.5c.2 1 1 1.5 2 1.5h8.5c1 0 1.6-.6 1.9-1.6L21 7H6m4 13a.8.8 0 1 1-1.6 0 .8.8 0 0 1 1.6 0Zm9 0a.8.8 0 1 1-1.6 0 .8.8 0 0 1 1.6 0Z",
  fire: "M12 2c1 5-5 5-3 10 1.4 0 2.5-1.5 3-3 5 2.5 2 6 4 7 2-1.5 2-4 1.5-6 6 6 2 12-5.5 12-5 0-8-3.3-8-7.5C4 10 8.5 8.5 8 5c1.7.5 2.5 1.5 2.5 2.5C12 6 12.5 4.5 12 2Z",
  "thumb-up":
    "M3 10h4v11H3Zm4 1 5-7c.5-1 2-1 2.4 0 .6 1.8 0 3.8-.6 5H19c1.5 0 2.1 1 1.8 2.5l-1.6 7.6c-.2 1-1 1.6-2.2 1.6h-6L7 19",
  percent:
    "m5 19 14-14M9 6.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm11 11a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
  copy: "M8 8h12v13H8zM16 8V3H3v13h5",
  zoom: "M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5",
};
const aliases: Record<string, string> = {
  profile: "user",
  basket: "cart",
  bag: "paket-vpp",
  delivery: "kurerskie-pakety",
  book: "articles",
  arrow: "chevron",
};
export const iconNames = [
  ...new Set([...Object.keys(figmaIcons), ...Object.keys(strokes)]),
].sort();
export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  const key = aliases[name] ?? name;
  const length = size <= 16 ? 16 : size <= 20 ? 20 : 24;
  const style = { width: length / 16 + "rem", height: length / 16 + "rem" };
  if (strokes[key])
    return (
      <svg
        className="icon"
        aria-hidden="true"
        focusable="false"
        style={style}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={strokes[key]} vectorEffect="non-scaling-stroke" />
      </svg>
    );
  const Glyph = figmaIcons[key as keyof typeof figmaIcons];
  return Glyph ? (
    <Glyph
      className="icon"
      aria-hidden="true"
      focusable="false"
      style={style}
    />
  ) : null;
}
