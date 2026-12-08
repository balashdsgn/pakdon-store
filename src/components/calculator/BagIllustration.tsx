"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { CalculatorConfig } from "@/lib/pricing/calculator";

export function bagImage(valve: CalculatorConfig["valve"]) {
  return (
    "/images/calculator/" +
    (valve === "none" ? "without-flap" : "with-flap") +
    ".webp"
  );
}

function Measure({ value, position }: { value: string; position: string }) {
  const reduced = useReducedMotion();
  return (
    <g
      transform={position}
      className="bag-measure"
      textAnchor="middle"
      fill="currentColor"
    >
      <AnimatePresence initial={false}>
        <motion.text
          key={value}
          x={0}
          y={0}
          fontSize={30}
          dominantBaseline="middle"
          initial={{ opacity: 0, y: reduced ? 0 : 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduced ? 0 : -8 }}
          transition={{ duration: reduced ? 0 : 0.15 }}
        >
          {value} см
        </motion.text>
      </AnimatePresence>
    </g>
  );
}

export function BagIllustration({
  width,
  length,
  valve,
}: Pick<CalculatorConfig, "width" | "length" | "valve">) {
  const label = (n: number) =>
    Number.isFinite(n) && n >= 5 && n <= 150 ? n.toLocaleString("ru-RU") : "—";
  const w = label(width),
    l = label(length),
    flap = valve !== "none";
  return (
    <div
      className="bag-illustration"
      role="img"
      aria-label={
        "Пакет ВПП. Ширина " +
        w +
        " см, длина " +
        l +
        " см. " +
        (flap ? "С клапаном и клеевым слоем." : "Без клапана.")
      }
    >
      <svg
        viewBox="0 0 500 540"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        focusable="false"
      >
        {(["none", "adhesive"] as const).map((v) => (
          <image
            key={v}
            href={bagImage(v)}
            x="100"
            y="24"
            width="338"
            height="435"
            className="bag-photo"
            data-visible={flap === (v !== "none")}
          />
        ))}
        <text
          className="bag-liner"
          data-visible={flap}
          textAnchor="middle"
          x="269"
          y="53"
          fontSize="16"
          fill="currentColor"
        >
          Клеевой слой
        </text>
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <path d="M66 114H84 M75 114V457 M66 457H84" />
          <path d="M102 475V495 M102 485H436 M436 475V495" />
        </g>
        <Measure value={l} position="translate(48 286) rotate(90)" />
        <Measure value={w} position="translate(269 517)" />
      </svg>
    </div>
  );
}
