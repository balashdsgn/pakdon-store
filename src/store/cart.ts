"use client";
import { useEffect, useState } from "react";
import type { PackDetails, PackUnit } from "@/lib/api/types";
import { create } from "zustand";
import {
  persist,
  createJSONStorage,
  type StateStorage,
} from "zustand/middleware";
import {
  bagPrice,
  lineUnitPrice,
  type CalculatorConfig,
} from "@/lib/pricing/calculator";

export interface CartLine {
  id: string;
  productId: string;
  productSlug?: string;
  variantId: string;
  article: string;
  name: string;
  shortName?: string;
  packUnitLabel?: PackUnit;
  packDetails?: PackDetails;
  image: string;
  pricePerUnit: number;
  packQty: number;
  packs: number;
  unit: string;
  externalId1C: string | null;
  variantExternalId1C: string | null;
  custom?: CalculatorConfig;
  priceTiers?: { minPacks: number; discountPercent: number }[];
}
type Change =
  | { kind: "add"; line: CartLine; quantity: number }
  | { kind: "adjust"; id: string; delta: number }
  | { kind: "remove"; id: string }
  | { kind: "restore"; line: CartLine; index: number }
  | { kind: "clear" };
interface Snapshot {
  lines: CartLine[];
  applied: string[];
}
interface Cart extends Snapshot {
  add(line: CartLine, qty?: number): Promise<void>;
  setQuantity(id: string, n: number): Promise<void>;
  restore(line: CartLine, index: number): Promise<void>;
  clear(): Promise<void>;
  flush(): Promise<void>;
}
const key = "pad-shop-cart-v1";
const pendingPrefix = key + ":pending:";
let serial = 0;
let memoryOnly = false;
function snapshot(value: Partial<Snapshot> | undefined): Snapshot {
  return {
    lines: Array.isArray(value?.lines)
      ? value.lines.filter(
          (l) =>
            l &&
            typeof l.id === "string" &&
            typeof l.variantId === "string" &&
            Number.isSafeInteger(l.packs) &&
            l.packs > 0 &&
            Number.isFinite(l.pricePerUnit) &&
            l.packQty > 0,
        )
      : [],
    applied: Array.isArray(value?.applied)
      ? value.applied.filter((id) => typeof id === "string")
      : [],
  };
}
const storage: StateStorage = {
  getItem(name) {
    try {
      return memoryOnly ? null : localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem(name, json) {
    try {
      localStorage.setItem(name, json);
    } catch {
      memoryOnly = true;
    }
  },
  removeItem(name) {
    try {
      localStorage.removeItem(name);
    } catch {
      memoryOnly = true;
    }
  },
};
function withQuantity(line: CartLine, count: number): CartLine {
  const packs = Math.max(1, Math.min(9_999_999, count));
  if (!line.custom) return { ...line, packs };
  const custom = { ...line.custom, quantity: packs };
  return { ...line, packs, custom, pricePerUnit: bagPrice(custom) };
}
function applyChange(lines: CartLine[], change: Change): CartLine[] {
  switch (change.kind) {
    case "clear":
      return [];
    case "remove":
      return lines.filter((line) => line.id !== change.id);
    case "restore": {
      const current = lines.find((line) => line.id === change.line.id);
      if (current)
        return lines.map((line) =>
          line === current
            ? withQuantity(line, line.packs + change.line.packs)
            : line,
        );
      const next = [...lines];
      next.splice(Math.max(0, change.index), 0, change.line);
      return next;
    }
    case "adjust":
      return lines.map((line) =>
        line.id === change.id
          ? withQuantity(line, line.packs + change.delta)
          : line,
      );
    case "add": {
      const match = lines.find((line) => line.id === change.line.id);
      if (!match) return [...lines, withQuantity(change.line, change.quantity)];
      return lines.map((line) =>
        line === match
          ? withQuantity(line, line.packs + change.quantity)
          : line,
      );
    }
  }
}
export const useCart = create<Cart>()(
  persist(
    (set, get) => {
      // Write the intention before yielding. A navigation or tab close between click and lock acquisition must keep the purchase.
      const drain = () => {
        const ids = Object.keys(localStorage)
          .filter((k) => k.startsWith(pendingPrefix))
          .sort();
        if (!ids.length) return;
        const raw = localStorage.getItem(key);
        let current: Snapshot = get();
        if (raw) {
          try {
            current = snapshot(JSON.parse(raw).state);
          } catch {
            /* The in-memory cart is the recovery copy. */
          }
        }
        let lines = current.lines;
        for (const id of ids) {
          if (current.applied.includes(id)) continue;
          const item = localStorage.getItem(id);
          if (item) lines = applyChange(lines, JSON.parse(item) as Change);
        }
        // A single atomic snapshot records the mutations that were committed before cleaning up their keys.
        set({ lines, applied: ids });
        for (const id of ids) localStorage.removeItem(id);
      };
      const flush = async () => {
        if (memoryOnly) return;
        try {
          if (typeof navigator !== "undefined" && navigator.locks)
            await navigator.locks.request(key, drain);
          else drain();
        } catch {
          memoryOnly = true;
        }
      };
      const submit = async (change: Change) => {
        if (!memoryOnly) {
          try {
            const id = [
              Date.now().toString(36),
              String(serial++).padStart(6, "0"),
              Math.random().toString(36).slice(2),
            ].join("-");
            localStorage.setItem(pendingPrefix + id, JSON.stringify(change));
          } catch {
            memoryOnly = true;
          }
        }
        if (memoryOnly) {
          set((s) => ({ lines: applyChange(s.lines, change) }));
          return;
        }
        await flush();
      };
      return {
        lines: [],
        applied: [],
        flush,
        async add(line, qty = line.packs || 1) {
          if (Number.isSafeInteger(qty) && qty > 0)
            await submit({ kind: "add", line, quantity: qty });
        },
        async setQuantity(id, n) {
          if (!Number.isSafeInteger(n)) return;
          const current =
            get().lines.find((line) => line.id === id)?.packs ?? 0;
          await submit(
            n <= 0
              ? { kind: "remove", id }
              : { kind: "adjust", id, delta: n - current },
          );
        },
        restore: (line, index) => submit({ kind: "restore", line, index }),
        clear: () => submit({ kind: "clear" }),
      };
    },
    {
      name: key,
      storage: createJSONStorage(() => storage),
      skipHydration: true,
      partialize: ({ lines, applied }) => ({ lines, applied }),
      merge: (saved, current) =>
        saved
          ? { ...current, ...snapshot(saved as Partial<Snapshot>) }
          : current,
    },
  ),
);
export const cartTotal = (lines: CartLine[]) =>
  lines.reduce(
    (sum, line) =>
      sum +
      Math.round(
        lineUnitPrice(line.pricePerUnit, line.packs, line.priceTiers) * 100,
      ) *
        line.packQty *
        line.packs,
    0,
  ) / 100;
export function CartHydration() {
  useEffect(() => {
    void useCart.persist.rehydrate();
    void useCart.getState().flush();
    document.documentElement.dataset.shopReady = "true";
    const update = (e: StorageEvent) => {
      if (e.key === key || e.key === null) void useCart.persist.rehydrate();
      if (e.newValue && e.key?.startsWith(pendingPrefix))
        void useCart.getState().flush();
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);
  return null;
}
export function useCartReady() {
  const [ready, set] = useState(false);
  useEffect(() => {
    set(useCart.persist.hasHydrated());
    return useCart.persist.onFinishHydration(() => set(true));
  }, []);
  return ready;
}
