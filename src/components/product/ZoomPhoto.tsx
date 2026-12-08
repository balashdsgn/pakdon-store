"use client";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { ProductListItem } from "@/lib/api/types";
import { ProductPhoto } from "./ProductPhoto";
type Point = { x: number; y: number };
type Transform = Point & { scale: number };
const origin: Transform = { x: 0, y: 0, scale: 1 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});
const bound = (n: number, limit: number) =>
  Math.max(-limit, Math.min(limit, n));

export function ZoomPhoto({
  item,
  index,
  onZoom,
  onDismiss,
  active,
  near,
}: {
  item: ProductListItem;
  index: number;
  onZoom: (value: boolean) => void;
  onDismiss: () => void;
  active: boolean;
  near: boolean;
}) {
  const [pose, setPose] = useState(origin),
    current = useRef(origin),
    box = useRef<HTMLButtonElement>(null);
  const fingers = useRef(new Map<number, Point>()),
    down = useRef<{ point: Point; pose: Transform; type: string } | null>(null);
  const pinch = useRef<{
      center: Point;
      distance: number;
      pose: Transform;
    } | null>(null),
    moved = useRef(false),
    lastTap = useRef<{ time: number; point: Point } | null>(null);
  function update(scale: number, x: number, y: number) {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const next = {
      scale,
      x: bound(x, (r.width * (scale - 1)) / 2),
      y: bound(y, (r.height * (scale - 1)) / 2),
    };
    if (current.current.scale > 1 !== scale > 1) onZoom(scale > 1);
    current.current = next;
    setPose(next);
  }
  function zoomAt(
    point: Point,
    scale: number,
    base = current.current,
    from = point,
  ) {
    const r = box.current!.getBoundingClientRect();
    const cx = r.left + r.width / 2,
      cy = r.top + r.height / 2,
      ratio = scale / base.scale;
    update(
      scale,
      point.x - cx - (from.x - cx - base.x) * ratio,
      point.y - cy - (from.y - cy - base.y) * ratio,
    );
  }
  function toggle(point: Point) {
    if (current.current.scale > 1) update(1, 0, 0);
    else zoomAt(point, 2);
  }
  const point = (e: PointerEvent<HTMLButtonElement>) => ({
    x: e.clientX,
    y: e.clientY,
  });
  function start(e: PointerEvent<HTMLButtonElement>) {
    if (!active || e.button !== 0) return;
    const p = point(e);
    fingers.current.set(e.pointerId, p);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (fingers.current.size === 1) {
      down.current = { point: p, pose: current.current, type: e.pointerType };
      moved.current = false;
    }
    if (fingers.current.size === 2) {
      const [a, b] = Array.from(fingers.current.values());
      if (a && b) {
        pinch.current = {
          center: middle(a, b),
          distance: distance(a, b),
          pose: current.current,
        };
        moved.current = true;
      }
    }
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (!fingers.current.has(e.pointerId)) return;
    const p = point(e);
    fingers.current.set(e.pointerId, p);
    if (pinch.current && fingers.current.size === 2) {
      const [a, b] = Array.from(fingers.current.values());
      if (!a || !b) return;
      const initial = pinch.current;
      const scale = Math.max(
        1,
        Math.min(
          3,
          (initial.pose.scale * distance(a, b)) / Math.max(1, initial.distance),
        ),
      );
      zoomAt(middle(a, b), scale, initial.pose, initial.center);
      return;
    }
    const first = down.current;
    if (!first) return;
    if (distance(p, first.point) > 7) moved.current = true;
    if (first.pose.scale > 1)
      update(
        first.pose.scale,
        first.pose.x + p.x - first.point.x,
        first.pose.y + p.y - first.point.y,
      );
  }
  function finish(e: PointerEvent<HTMLButtonElement>, cancelled = false) {
    if (!fingers.current.delete(e.pointerId)) return;
    const p = point(e),
      first = down.current;
    if (pinch.current) {
      pinch.current = null;
      const remaining = [...fingers.current.values()][0];
      down.current = remaining
        ? { point: remaining, pose: current.current, type: e.pointerType }
        : null;
      moved.current = true;
      return;
    }
    if (fingers.current.size) return;
    down.current = null;
    if (!first || cancelled) return;
    const dx = p.x - first.point.x,
      dy = p.y - first.point.y;
    if (
      first.type !== "mouse" &&
      current.current.scale === 1 &&
      dy > 90 &&
      dy > Math.abs(dx) * 1.6
    ) {
      onDismiss();
      return;
    }
    if (moved.current || distance(first.point, p) > 8) return;
    if (first.type === "mouse") {
      const now = performance.now(),
        previous = lastTap.current;
      if (
        previous &&
        now - previous.time < 280 &&
        distance(previous.point, p) < 8
      ) {
        lastTap.current = null;
        return;
      }
      toggle(p);
      lastTap.current = { time: now, point: p };
      return;
    }
    const now = performance.now(),
      previous = lastTap.current;
    if (
      previous &&
      now - previous.time < 340 &&
      distance(previous.point, p) < 35
    ) {
      toggle(p);
      lastTap.current = null;
    } else lastTap.current = { time: now, point: p };
  }
  const image = item.images[index]!;
  return (
    <button
      ref={box}
      type="button"
      className="lightbox-photo-button"
      aria-label={pose.scale > 1 ? "Уменьшить фото" : "Увеличить фото"}
      aria-pressed={pose.scale > 1}
      tabIndex={active ? 0 : -1}
      data-zoomed={pose.scale > 1}
      style={
        {
          aspectRatio: `${image.width} / ${image.height}`,
          "--photo-ratio": image.width / image.height,
        } as CSSProperties
      }
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={(e) => finish(e, true)}
      onLostPointerCapture={(e) => finish(e, true)}
      onClick={(e) => {
        if (e.detail === 0) {
          const r = e.currentTarget.getBoundingClientRect();
          toggle({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
        }
      }}
    >
      <span
        className="lightbox-image"
        style={{
          transform: `translate(${pose.x}px,${pose.y}px) scale(${pose.scale})`,
          viewTransitionName: active ? "lightbox-photo" : undefined,
        }}
      >
        <ProductPhoto
          item={item}
          index={index}
          sizes="(max-width:767px) 100vw, 90vmin"
          eager={near}
        />
      </span>
    </button>
  );
}
