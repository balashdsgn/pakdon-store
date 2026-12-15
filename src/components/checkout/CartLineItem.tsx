"use client";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import Link from "@/components/ui/StoreLink";
import { Overlay } from "@/components/ui/Overlay";
import { PhotoImage } from "@/components/ui/PhotoImage";
import { money } from "@/lib/money";
import { usePresence } from "motion/react";
import { Icon } from "@/components/ui/Icon";
import { Stepper } from "@/components/ui/Stepper";
import { useDialog } from "@/components/ui/state";
import { Price } from "@/components/ui/Price";
import { formatLineQuantity } from "@/lib/format/pack";
import { linePrices } from "@/lib/checkout/pricing";
import { swipeAxis, swipeOffset, swipeOutcome } from "@/lib/checkout/swipe";
import { useCart, type CartLine } from "@/store/cart";
import { typo } from "@/lib/format/typo";

type Gesture = {
  id: number;
  x: number;
  y: number;
  width: number;
  reveal: number;
  start: number;
  axis?: "horizontal" | "vertical";
  latest: number;
  samples: { x: number; t: number }[];
};

export default function CartLineItem({
  line,
  open,
  onOpen,
  onRemovingLast,
}: {
  line: CartLine;
  open: boolean;
  onOpen: (id: string | null) => void;
  onRemovingLast: () => void;
}) {
  const { toast } = useDialog();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const dragged = useRef(false);
  const [present, finishExit] = usePresence();
  const row = useRef<HTMLLIElement>(null),
    front = useRef<HTMLDivElement>(null),
    removeButton = useRef<HTMLButtonElement>(null);
  const gesture = useRef<Gesture | null>(null),
    frame = useRef(0),
    removing = useRef(false);
  function paint(px: number, reveal: number) {
    if (front.current)
      front.current.style.transform = "translate3d(" + -px + "px,0,0)";
    row.current?.style.setProperty(
      "--swipe-icon-scale",
      String(0.8 + 0.2 * Math.min(1, Math.max(0, px / reveal))),
    );
  }
  useEffect(() => {
    if (!present || removing.current || gesture.current) return;
    const reveal = removeButton.current?.offsetWidth || 1;
    paint(open ? reveal : 0, reveal);
  }, [open, present]);
  useEffect(() => {
    if (present) {
      removing.current = false;
      if (row.current?.dataset.exit) {
        delete row.current.dataset.exit;
        paint(0, removeButton.current?.offsetWidth || 1);
      }
      return;
    }
    const el = row.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishExit?.();
      return;
    }
    cancelAnimationFrame(frame.current);
    const mobile = matchMedia("(max-width:767px)").matches;
    el.dataset.exit = mobile ? "slide" : "collapse";
    if (mobile && front.current)
      front.current.style.transform = "translate3d(-100%,0,0)";
    const collapse = window.setTimeout(
      () => {
        el.dataset.exit = "collapse";
      },
      mobile ? 200 : 0,
    );
    const done = window.setTimeout(() => finishExit?.(), mobile ? 420 : 220);
    return () => {
      clearTimeout(collapse);
      clearTimeout(done);
    };
  }, [present, finishExit]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  function remove() {
    const cart = useCart.getState();
    const index = cart.lines.findIndex((l) => l.id === line.id),
      saved = cart.lines[index];
    if (!saved || removing.current) return;
    removing.current = true;
    if (cart.lines.length === 1) onRemovingLast();
    if (open) onOpen(null);
    void cart.setQuantity(saved.id, 0).then(() => {
      toast("Товар удалён", {
        duration: 5000,
        action: {
          label: "Отменить",
          onClick: () => {
            void useCart.getState().restore(saved, index);
          },
        },
      });
    });
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    dragged.current = false;
    if (
      !present ||
      !e.isPrimary ||
      e.button !== 0 ||
      !matchMedia("(max-width:767px)").matches ||
      (e.target as Element).closest("button:not(.ck-product),input")
    )
      return;
    const reveal = removeButton.current?.offsetWidth || 1;
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      width: e.currentTarget.clientWidth,
      reveal,
      start: open ? reveal : 0,
      latest: 0,
      samples: [{ x: e.clientX, t: e.timeStamp }],
    };
    // Keep an ordinary tap targeted at the link. Claim only actual swipes.
    if (!(e.target as Element).closest(".ck-product"))
      e.currentTarget.setPointerCapture(e.pointerId);
    if (!open) onOpen(null);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = g.x - e.clientX;
    g.axis ??= swipeAxis(dx, e.clientY - g.y);
    if (g.axis === "vertical") {
      gesture.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId))
        e.currentTarget.releasePointerCapture(e.pointerId);
      return;
    }
    if (!g.axis) return;
    if (!dragged.current) {
      dragged.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (row.current) row.current.dataset.dragging = "true";
    g.samples = g.samples.filter((p) => e.timeStamp - p.t < 125);
    g.samples.push({ x: e.clientX, t: e.timeStamp });
    g.latest = swipeOffset(g.start + dx, g.width);
    if (!frame.current)
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        paint(g.latest, g.reveal);
      });
  }
  function end(e: PointerEvent<HTMLDivElement>, cancelled = false) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    if (row.current) delete row.current.dataset.dragging;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (g.axis !== "horizontal" || cancelled) {
      paint(open ? g.reveal : 0, g.reveal);
      return;
    }
    const sample = g.samples.find((p) => e.timeStamp - p.t <= 125);
    const velocity = sample
      ? (sample.x - e.clientX) / Math.max(1, e.timeStamp - sample.t)
      : 0;
    const outcome = swipeOutcome(
      g.start + g.x - e.clientX,
      velocity,
      g.width,
      g.reveal,
    );
    if (outcome === "remove") {
      remove();
      return;
    }
    paint(outcome === "open" ? g.reveal : 0, g.reveal);
    onOpen(outcome === "open" ? line.id : null);
  }
  const step = line.custom ? 100 : 1;
  const prices = linePrices(line);
  const name = typo(line.shortName || line.name);
  const image =
    typeof line.image === "string" && line.image.startsWith("/images/")
      ? line.image
      : "/images/categories/all.webp";
  function product(children: ReactNode, photo = false) {
    const props = {
      className: photo ? "ck-product ck-photo" : "ck-product ck-name",
      tabIndex: photo ? -1 : undefined,
      "aria-label": photo ? name : undefined,
    };
    if (line.custom)
      return (
        <button
          {...props}
          type="button"
          aria-haspopup="dialog"
          onClick={() => setDetailsOpen(true)}
        >
          {children}
        </button>
      );
    // Earlier stored carts predate productSlug. Mock IDs match their slugs.
    const slug = encodeURIComponent(line.productSlug || line.productId);
    const variant = encodeURIComponent(line.variantId);
    return (
      <Link
        {...props}
        intent
        href={`/product/${slug}?v=${variant}`}
        scroll={false}
        draggable={false}
      >
        {children}
      </Link>
    );
  }
  return (
    <li
      className="ck-line"
      ref={row}
      data-line-id={line.id}
      data-open={open}
      aria-hidden={!present || undefined}
    >
      <div className="ck-line-clip">
        <div className="ck-swipe-track">
          <button
            ref={removeButton}
            type="button"
            className="ck-swipe-delete"
            onClick={remove}
            tabIndex={open ? 0 : -1}
            aria-hidden={!open}
            disabled={!present || !open}
            aria-label={"Удалить " + line.name}
          >
            <Icon name="trash" />
          </button>
          <div
            className="ck-line-front"
            ref={front}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={(e) => end(e, true)}
            onLostPointerCapture={(e) => {
              if (e.target === e.currentTarget) end(e, true);
            }}
            onClickCapture={(e) => {
              if (dragged.current && e.detail) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
          >
            {product(
              <PhotoImage
                src={image}
                alt=""
                draggable={false}
                width={80}
                height={80}
                sizes="(max-width:767px) 57px, 80px"
              />,
              true,
            )}
            <div className="ck-line-body">
              <p>{product(name)}</p>
              <span className="ck-sr">
                {formatLineQuantity(line, line.packs)}
              </span>
              <div className="ck-line-lower">
                <Stepper
                  value={line.packs}
                  step={step}
                  label={line.custom ? "шт." : line.packUnitLabel || "уп."}
                  max={line.custom ? 9_999_900 : 9_999_999}
                  light
                  variant="line"
                  onChange={(quantity) => {
                    if (!present || removing.current) return;
                    if (quantity < step) remove();
                    else void useCart.getState().setQuantity(line.id, quantity);
                  }}
                />
                <Price value={prices.total} old={prices.listCents / 100} />
              </div>
            </div>
          </div>
        </div>
      </div>
      {line.custom && detailsOpen && (
        <Overlay
          title="Пакет по вашим размерам"
          open
          onClose={() => setDetailsOpen(false)}
        >
          <div className="ck-custom-product">
            <PhotoImage src={image} alt="" width={320} height={320} />
            <p>{name}</p>
            <p>
              {formatLineQuantity(line, line.packs)} × {money(prices.unitPrice)}
            </p>
            <strong>{money(prices.total)}</strong>
          </div>
        </Overlay>
      )}
    </li>
  );
}
