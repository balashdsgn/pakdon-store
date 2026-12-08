import type {
  Characteristic,
  Measurements,
  PackDetails,
} from "../src/lib/api/types";
import { formatNumber, plural } from "../src/lib/format";

type Row = {
  family: string;
  art: string;
  article: string;
  name: string;
  options: Record<string, string>;
};
export function axisLabel(
  code: string,
  raw: string,
  translated: string,
  unit?: string,
) {
  if (code === "layers")
    return `${raw} ${plural(Number(raw), ["слой", "слоя", "слоёв"])}`;
  if (code === "bubble") return `Пузырь ${translated} мм`;
  return unit ? `${translated} ${unit}` : translated;
}
function magnitude(raw: string | undefined, unit: string) {
  if (!raw?.endsWith(` ${unit}`)) return undefined;
  const value = Number(raw.slice(0, -unit.length).trim().replace(",", "."));
  return value > 0 && Number.isFinite(value) ? value : undefined;
}
export function presentation(row: Row, specs: Characteristic[]) {
  const values = new Map(specs.map((s) => [s.label, s.value]));
  const take = (...keys: string[]) =>
    keys.map((k) => values.get(k)).find(Boolean);
  const envelope = row.art === "white-kraft-seal" || row.art === "metal-seal";
  const width = take(envelope ? "Ширина снаружи" : "Ширина");
  const length = take(envelope ? "Длина снаружи" : "Длина");
  const thickness = take("Толщина");
  const mass = take("Масса рулона");
  const roll =
    row.family === "vpp-v-rulonah" ||
    row.family === "mini-rulon" ||
    row.family === "teploizolyaciya";
  const winding =
    take("Длина намотки", "Намотка") ??
    (roll || row.family === "kleykaya-lenta" ? length : undefined);
  const flap = take("Клапан");
  const measurements: Measurements = {
    width,
    length,
    thickness,
    mass,
    winding,
    flap,
  };
  const packDetails: PackDetails = {};
  if (roll) {
    const widthM = magnitude(width, "м");
    const lengthM = magnitude(winding, "м");
    const area =
      magnitude(take("Площадь рулона"), "м²") ??
      (widthM && lengthM
        ? Math.round(widthM * lengthM * 100) / 100
        : undefined);
    if (area) packDetails.areaM2 = area;
  }
  if (row.family === "stretch-plenka") {
    packDetails.rollMassKg = magnitude(mass, "кг");
    packDetails.widthMm = magnitude(width, "мм");
  }
  const shortName = row.name
    .replace("из белого крафта", "крафт")
    .replace("из лавсана", "лавсан")
    .replace("Стрейч-плёнка ручная,", "Стрейч ручной")
    .replace("Стрейч-плёнка машинная,", "Стрейч машинный")
    .replace("Клейкая лента с логотипом", "Скотч с логотипом")
    .replace("Клейкая лента коричневая", "Скотч коричневый")
    .replace("Клейкая лента ", "Скотч ");
  // The number is kept as the wire value; UI labels carry the unit.
  const bubble = magnitude(take("Диаметр пузыря"), "мм");
  const options =
    row.family === "vpp-v-rulonah" || row.family === "mini-rulon"
      ? { ...row.options, ...(bubble ? { bubble: String(bubble) } : {}) }
      : row.options;
  return { shortName, art: row.art, measurements, packDetails, options };
}
export function categoryOption(
  value: string,
  code: string,
  category: string,
  defaultUnit?: string,
) {
  const unit =
    category === "paket-vpp" && ["width", "length"].includes(code)
      ? "см"
      : defaultUnit;
  return axisLabel(code, value, formatNumber(Number(value)), unit);
}
