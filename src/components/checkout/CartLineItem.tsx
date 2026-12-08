"use client";
import Image from "next/image";
import { useEffect, useRef, type PointerEvent } from "react";
import { usePresence } from "motion/react";
import { Icon, IconButton, Stepper, useDialog } from "@/components/ui";
import { formatLineQuantity } from "@/lib/format/pack";
import { money } from "@/lib/money";
import { linePrices } from "@/lib/checkout/pricing";
import { swipeAxis, swipeOffset, swipeOutcome } from "@/lib/checkout/swipe";
import { useCart, type CartLine } from "@/store/cart";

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
    if (
      !present ||
      !e.isPrimary ||
      e.button !== 0 ||
      !matchMedia("(max-width:767px)").matches ||
      (e.target as Element).closest("button,input,a")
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
            onLostPointerCapture={(e) => end(e, true)}
          >
            <div className="ck-line-image">
              <Image fill sizes="5.75rem" src={line.image} alt="" />
            </div>
            <div className="ck-line-body">
              <p>{line.shortName || line.name}</p>
              <small>{formatLineQuantity(line, line.packs)}</small>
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
                <strong>{money(linePrices(line).total)}</strong>
              </div>
            </div>
            <IconButton
              icon="trash"
              label={"Удалить позицию " + line.name}
              className="ck-desktop-delete"
              tone="secondary"
              onClick={remove}
            />
          </div>
        </div>
      </div>
    </li>
  );
}
