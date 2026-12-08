"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { Icon, useDialog } from "@/components/ui";
import { money } from "@/lib/money";
import { linePrices } from "@/lib/checkout/pricing";
import { useCart, type CartLine } from "@/store/cart";

export default function CartLineItem({ line }: { line: CartLine }) {
  const [offset, setOffset] = useState(0),
    start = useRef<{ x: number; y: number; offset: number } | null>(null);
  const edit = useCart((s) => s.setQuantity),
    add = useCart((s) => s.add),
    { toast } = useDialog();
  function remove() {
    edit(line.id, 0);
    toast("Товар удалён", () =>
      add({ ...line, packs: line.packs }, line.packs),
    );
  }
  const quantity = line.packs,
    step = line.custom ? 100 : 1;
  return (
    <li className="ck-line">
      <button
        type="button"
        className="ck-swipe-delete"
        onClick={remove}
        aria-label={"Удалить " + line.name}
      >
        <Icon name="trash" />
      </button>
      <div
        className="ck-line-front"
        style={{ transform: offset ? `translateX(-${offset}rem)` : undefined }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) start.current = { x: t.clientX, y: t.clientY, offset };
        }}
        onTouchMove={(e) => {
          const t = e.touches[0],
            s = start.current;
          if (!t || !s) return;
          const dx = s.x - t.clientX;
          if (Math.abs(t.clientY - s.y) > Math.abs(dx) + 8) {
            start.current = null;
            return;
          }
          if (Math.abs(dx) > 6)
            setOffset(
              Math.min(
                4.5,
                Math.max(
                  0,
                  s.offset +
                    dx /
                      (parseFloat(
                        getComputedStyle(document.documentElement).fontSize,
                      ) || 16),
                ),
              ),
            );
        }}
        onTouchEnd={() => {
          if (start.current) setOffset(offset > 2 ? 4.5 : 0);
          start.current = null;
        }}
        onTouchCancel={() => {
          setOffset(0);
          start.current = null;
        }}
      >
        <div className="ck-line-image">
          <Image fill sizes="5.75rem" src={line.image} alt="" />
        </div>
        <div className="ck-line-body">
          <p>{line.name}</p>
          <small>
            {(quantity * line.packQty).toLocaleString("ru-RU")} {line.unit}
            {["шт", "рул"].includes(line.unit) ? "." : ""}
          </small>
          <div className="ck-line-lower">
            <div className="ck-step">
              <button
                type="button"
                aria-label={"Уменьшить количество " + line.name}
                onClick={() =>
                  quantity <= step ? remove() : edit(line.id, quantity - step)
                }
              >
                −
              </button>
              <span>
                {quantity.toLocaleString("ru-RU")} {line.custom ? "шт." : "уп."}
              </span>
              <button
                type="button"
                aria-label={"Увеличить количество " + line.name}
                onClick={() => edit(line.id, quantity + step)}
              >
                +
              </button>
            </div>
            <strong>{money(linePrices(line).total)}</strong>
          </div>
        </div>
        <button
          type="button"
          className="ck-desktop-delete"
          aria-label={"Удалить позицию " + line.name}
          onClick={remove}
        >
          <Icon name="trash" />
        </button>
      </div>
    </li>
  );
}
