"use client";
import type { ReactElement, ReactNode } from "react";
import { Popover } from "radix-ui";
export default function SortPopover({
  trigger,
  list,
  open,
  setOpen,
}: {
  trigger: ReactElement;
  list: ReactNode;
  open: boolean;
  setOpen: (value: boolean) => void;
}) {
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="catalog-sort-pop"
          aria-label="Сортировка"
          sideOffset={6}
          collisionPadding={12}
          align="start"
        >
          {list}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
