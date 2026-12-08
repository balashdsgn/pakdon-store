"use client";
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
  yandex: "Яндекс Доставка",
  ozon: "OZON",
  dellin: "Деловые Линии",
  pek: "ПЭК",
  dpd: "DPD",
  baikal: "Байкал Сервис",
  kit: "КИТ",
} as const;
export function CheckoutIcon({ name }: { name: string }) {
  const url = "/images/checkout/" + name + ".svg";
  return (
    <span
      aria-hidden="true"
      className={"ck-icon" + (name === "sbp" ? " ck-sbp" : "")}
      style={
        name === "sbp"
          ? { backgroundImage: `url(${url})` }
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
  return (
    <fieldset
      className={"ck-choices ck-choices-" + name}
      data-count={values.length}
    >
      <legend className="ck-sr">{legend}</legend>
      {values.map((code) => (
        <label
          key={code}
          className={
            "ck-method pressable" + (selected === code ? " selected" : "")
          }
          onPointerDown={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            event.currentTarget.style.setProperty(
              "--x",
              event.clientX - box.left + "px",
            );
            event.currentTarget.style.setProperty(
              "--y",
              event.clientY - box.top + "px",
            );
          }}
          onKeyDown={(event) => {
            event.currentTarget.style.removeProperty("--x");
            event.currentTarget.style.removeProperty("--y");
          }}
        >
          <input
            type="radio"
            name={name}
            value={code}
            checked={selected === code}
            onChange={() => onChange(code)}
          />
          <CheckoutIcon name={code} />
          <span>{labels[code]}</span>
        </label>
      ))}
    </fieldset>
  );
}
