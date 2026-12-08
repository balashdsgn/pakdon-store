import { money } from "@/lib/money";

interface PriceProps {
  value: number;
  old?: number | null;
  unit?: string;
  className?: string;
  decimals?: number;
}

export function Price({
  value,
  old,
  unit,
  className = "",
  decimals = 2,
}: PriceProps) {
  return (
    <span className={"shop-price " + className}>
      <strong>{money(value, decimals)}</strong>
      {old != null && old > value && <del>{money(old, decimals)}</del>}
      {unit && <small className="price-unit">/ {unit}</small>}
    </span>
  );
}
