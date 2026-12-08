"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { ProductListItem } from "@/lib/api/types";
import { toCartLine } from "@/lib/pricing/cart-line";
import { money } from "@/lib/money";
import { AddToCart } from "./AddToCart";
export const badges = { hit: "Хит", new: "Новинка", sale: "Скидка" };
export function ProductCard({ item }: { item: ProductListItem }) {
  const [photo, setPhoto] = useState(0),
    start = useRef<number | null>(null),
    moved = useRef(false);
  const current = item.images[photo] ?? item.images[0];
  return (
    <article className="product-card" data-card={item.variantId}>
      <div
        className="card-picture"
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" && e.buttons === 0) {
            const box = e.currentTarget.getBoundingClientRect();
            setPhoto(
              Math.max(
                0,
                Math.min(
                  item.images.length - 1,
                  Math.floor(
                    ((e.clientX - box.left) / box.width) * item.images.length,
                  ),
                ),
              ),
            );
          }
        }}
        onPointerLeave={() => setPhoto(0)}
        onTouchStart={(e) => {
          start.current = e.touches[0]?.clientX ?? null;
          moved.current = false;
        }}
        onTouchEnd={(e) => {
          const x = e.changedTouches[0]?.clientX;
          if (
            start.current !== null &&
            x !== undefined &&
            Math.abs(start.current - x) > 30
          ) {
            moved.current = true;
            setPhoto(
              (v) =>
                (v + (x < start.current! ? 1 : -1) + item.images.length) %
                item.images.length,
            );
          }
        }}
      >
        {current && (
          <Image
            src={current.src}
            alt={current.alt}
            fill
            sizes="(max-width:767px) 46vw,(max-width:1199px) 30vw,18vw"
          />
        )}
        {item.badges[0] && (
          <span className="badge">{badges[item.badges[0]]}</span>
        )}
        <Link
          className="photo-link"
          href={item.href}
          prefetch={false}
          aria-label={item.name}
          tabIndex={-1}
          onClick={(e) => {
            if (moved.current) {
              e.preventDefault();
              moved.current = false;
            }
          }}
        />
      </div>
      <div className="card-body">
        <div className="photo-dots" aria-hidden="true">
          {item.images.map((im, i) => (
            <i key={im.src} className={photo === i ? "on" : ""} />
          ))}
        </div>
        <h3>
          <Link title={item.name} href={item.href} prefetch={false}>
            {item.name}
          </Link>
        </h3>
        <div className="card-price">
          <b>{money(item.pricePerUnit)}</b>
          <small>/ {item.unit}.</small>
          {item.oldPricePerUnit && <del>{money(item.oldPricePerUnit)}</del>}
        </div>
        <p className="card-pack">
          {item.packQty.toLocaleString("ru-RU")} {item.unit}. /{" "}
          {item.packUnitLabel}
        </p>
        <AddToCart
          line={toCartLine(item)}
          available={item.inStock}
          label={item.packUnitLabel}
        />
      </div>
    </article>
  );
}
