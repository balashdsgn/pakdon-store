"use client";
import type { Category, ProductListItem } from "@/lib/api/types";
import {
  categorySelection,
  filterValue,
  toggleOption,
} from "@/lib/catalog/filter-grid";
import { plural } from "@/lib/money";
import { Field } from "@/components/ui/Field";
import { Checkbox } from "@/components/ui/Checkbox";
import { Button } from "@/components/ui/Button";

export default function CategoryFilterForm({
  initial,
  category,
  draft,
  setDraft,
  apply,
}: {
  initial: ProductListItem[];
  category: Pick<Category, "filters">;
  draft: string;
  setDraft: (value: string) => void;
  apply: (next: URLSearchParams) => void;
}) {
  const proposed = new URLSearchParams(draft);
  const count = categorySelection(initial, category, proposed).length;
  function change(key: string, v: string) {
    const p = new URLSearchParams(draft);
    if (v) p.set(key, v);
    else p.delete(key);
    setDraft(p.toString());
  }
  return (
    <form
      className="filter-form stack"
      onSubmit={(e) => {
        e.preventDefault();
        apply(proposed);
      }}
    >
      {category.filters.map((f) => {
        const possible = new Set(
          categorySelection(initial, category, proposed, f.code).map((i) =>
            filterValue(i, f.code),
          ),
        );
        return (
          <fieldset key={f.code}>
            <legend>{f.label}</legend>
            <div className="row">
              {f.values.map((o) => {
                const picked = proposed.getAll(f.code).includes(o.value),
                  unavailable = !picked && !possible.has(o.value);
                return (
                  <button
                    key={o.value}
                    type="button"
                    className={"chip" + (picked ? " selected" : "")}
                    aria-pressed={picked}
                    disabled={unavailable}
                    title={
                      unavailable ? "Нет товаров с этим сочетанием" : undefined
                    }
                    onClick={() =>
                      setDraft(
                        toggleOption(proposed, f.code, o.value).toString(),
                      )
                    }
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      <fieldset>
        <legend>Цена</legend>
        <div className="two-fields">
          {[
            ["minPrice", "Цена от, ₽"],
            ["maxPrice", "Цена до, ₽"],
          ].map(([key, label]) => (
            <Field
              key={key}
              label={label!}
              type="number"
              step=".01"
              min="0"
              inputMode="decimal"
              value={proposed.get(key!) ?? ""}
              onChange={(e) => change(key!, e.target.value)}
            />
          ))}
        </div>
      </fieldset>
      <Checkbox
        label="Только в наличии"
        checked={proposed.get("stock") === "1"}
        onCheckedChange={(v) => change("stock", v ? "1" : "")}
      />
      <div className="filter-actions">
        <Button type="submit">
          Показать{" "}
          <span aria-live="polite" className="filter-count">
            <span key={count} className="filter-count-value">
              {count}
            </span>
          </span>{" "}
          {plural(count, ["товар", "товара", "товаров"])}
        </Button>
        <Button tone="secondary" onClick={() => setDraft("")}>
          Сбросить
        </Button>
      </div>
    </form>
  );
}
