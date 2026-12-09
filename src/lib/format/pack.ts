import type { PackDetails, PackUnit, Unit } from "../api/types";
import { formatNumber, plural } from "./index";
import { typo } from "./typo";

type PackItem = {
  packQty: number;
  unit?: Unit | "кор" | "кор." | string;
  packUnitLabel?: PackUnit;
  packDetails?: PackDetails;
};

export function formatPriceUnit(unit = "шт"): string {
  const code = unit.replace(/\.+$/, "");
  return ["шт", "рул", "уп", "кор"].includes(code) ? `${code}.` : code;
}

export function formatPack(item: PackItem): string {
  return typo(packDescription(item));
}

function packDescription(item: PackItem): string {
  const { packQty, unit, packDetails } = item;
  if (packQty > 1) {
    return `${formatNumber(packQty)} ${formatPriceUnit(unit)} / ${item.packUnitLabel ?? "уп."}`;
  }
  if (packDetails?.areaM2)
    return `${formatNumber(packDetails.areaM2)} м² в рулоне`;
  return [
    packDetails?.rollMassKg && `${formatNumber(packDetails.rollMassKg)} кг`,
    packDetails?.widthMm && `${formatNumber(packDetails.widthMm)} мм`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function formatLineQuantity(item: PackItem, packs: number): string {
  const count = packs * item.packQty;
  if (item.packUnitLabel === "рул." || formatPriceUnit(item.unit) === "рул.") {
    const area = item.packDetails?.areaM2;
    const rolls = `${formatNumber(count)} ${plural(count, ["рулон", "рулона", "рулонов"])}`;
    return area ? `${rolls} · ${formatNumber(count * area)} м²` : rolls;
  }
  return `${formatNumber(count)} ${formatPriceUnit(item.unit)}`;
}
