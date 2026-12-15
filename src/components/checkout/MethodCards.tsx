"use client";
import { useLayoutEffect, useRef } from "react";

export const deliveryLabels = {
  pickup_point: "ПВЗ",
  factory_pickup: "Самовывоз",
  courier: "Доставка",
} as const;
export const paymentLabels = {
  card: "По карте",
  sbp: "СБП",
  invoice: "Счёт",
  cash: "Наличными",
} as const;
export const carrierLabels = {
  all: "Любой",
  cdek: "СДЭК",
  avito: "Авито Доставка",
  ozon: "OZON",
  dellin: "Деловые Линии",
  pek: "ПЭК",
  dpd: "DPD",
  baikal: "Байкал Сервис",
  kit: "КИТ",
  yandex: "Яндекс Доставка",
} as const;
export function CheckoutIcon({
  name,
  selected,
}: {
  name: string;
  selected?: boolean;
}) {
  const url = "/images/checkout/" + name + ".svg";
  const colored = name === "sbp" && !selected;
  return (
    <span
      aria-hidden="true"
      className="ck-icon"
      style={
        colored
          ? { background: `url(${url}) center / contain no-repeat` }
          : { maskImage: `url(${url})` }
      }
    />
  );
}
export default function MethodCards<T extends string>({
  name,
  legend,
  labels,
  values,
  selected,
  onChange,
}: {
  name: string;
  legend: string;
  labels: Record<T, string>;
  values: readonly T[];
  selected: T;
  onChange: (code: T) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // When restoring a draft, reveal the selected card without moving the form.
    const scroller = track.current;
    const active = scroller?.querySelector(".selected");
    if (!scroller || !active) return;
    const box = scroller.getBoundingClientRect();
    const card = active.getBoundingClientRect();
    // Keep the next card peeking in when its full caption already fits.
    const caption = active
      .querySelector(".ck-method-caption")
      ?.getBoundingClientRect();
    if (
      caption &&
      caption.left >= box.left &&
      caption.right <= box.right &&
      !active.querySelector(":focus-visible")
    )
      return;
    if (card.left < box.left) scroller.scrollLeft += card.left - box.left;
    if (card.right > box.right) scroller.scrollLeft += card.right - box.right;
  }, [selected]);
  return (
    <fieldset className="ck-method-group">
      <legend className="ck-sr">{legend}</legend>
      <div ref={track} className={"ck-choices ck-choices-" + name}>
        {values.map((code) => (
          <label
            key={code}
            className={
              "ck-method pressable" + (selected === code ? " selected" : "")
            }
          >
            <input
              type="radio"
              name={name}
              value={code}
              checked={selected === code}
              onChange={() => onChange(code)}
            />
            <CheckoutIcon name={code} selected={selected === code} />
            <span className="ck-method-caption">{labels[code]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
