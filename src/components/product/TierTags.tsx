"use client";
import { useState } from "react";
import type { PackUnit, PriceTier } from "@/lib/api/types";
import { Icon } from "@/components/ui/Icon";
import { typo } from "@/lib/format/typo";

const loadPopover = () => import("./TierPopover");
type PopoverModule = Awaited<ReturnType<typeof loadPopover>>["Popover"];

export function TierTags({
  tiers,
  qty,
  unit,
}: {
  tiers: PriceTier[];
  qty: number;
  unit: PackUnit;
}) {
  const [popover, setPopover] = useState<PopoverModule>();
  const [open, setOpen] = useState<number | null>(null);
  const units =
    unit === "кор." ? "коробок" : unit === "рул." ? "рулонов" : "упаковок";
  async function activate(minPacks: number) {
    setOpen((selected) => (selected === minPacks ? null : minPacks));
    setPopover((await loadPopover()).Popover);
  }
  return (
    <div
      className="product-tier-tags"
      onPointerEnter={() => void loadPopover()}
      onFocusCapture={() => void loadPopover()}
    >
      {tiers.map((t) => {
        const button = (
          <button
            type="button"
            key={t.minPacks}
            className={`badge ${t.tone}`}
            data-active={qty >= t.minPacks}
            aria-label={`${typo(t.label)} · скидка ${t.discountPercent}%`}
            aria-haspopup="dialog"
            onClick={popover ? undefined : () => void activate(t.minPacks)}
          >
            <Icon
              name={t.tone === "purple" ? "percent" : "thumb-up"}
              size={20}
            />
            {typo(t.label)}
          </button>
        );
        if (!popover) return button;
        return (
          <popover.Root
            key={t.minPacks}
            open={open === t.minPacks}
            onOpenChange={(show) =>
              setOpen((current) =>
                show ? t.minPacks : current === t.minPacks ? null : current,
              )
            }
          >
            <popover.Trigger asChild>{button}</popover.Trigger>
            <popover.Portal>
              <popover.Content
                className="product-tier-tip"
                sideOffset={7}
                collisionPadding={14}
              >
                {typo(
                  `−${t.discountPercent}% при заказе от ${t.minPacks} ${units}`,
                )}
                <popover.Arrow />
              </popover.Content>
            </popover.Portal>
          </popover.Root>
        );
      })}
    </div>
  );
}
