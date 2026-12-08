import { figmaIcons } from "./FigmaIcons";
const aliases: Record<string, keyof typeof figmaIcons> = {
  profile: "user",
  basket: "cart",
  bag: "paket-vpp",
  delivery: "kurerskie-pakety",
  book: "articles",
  check: "down",
  close: "close",
  trash: "trash",
  phone: "user",
  arrow: "chevron",
};
export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  const Glyph = figmaIcons[aliases[name] ?? (name as keyof typeof figmaIcons)];
  return Glyph ? (
    <Glyph
      className="icon"
      aria-hidden="true"
      focusable="false"
      style={{ width: size / 16 + "rem", height: size / 16 + "rem" }}
    />
  ) : null;
}
