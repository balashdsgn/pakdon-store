"use client";
import { useState } from "react";
import { Accordion, Checkbox, RadioGroup, Tabs } from "radix-ui";
import { Button, Icon, Overlay, SelectField, Stepper } from "@/components/ui";
export function Showcase() {
  const [open, setOpen] = useState(false),
    [n, setN] = useState(1),
    [v, setV] = useState("1"),
    [checked, setChecked] = useState(false);
  return (
    <div className="surface stack">
      <h1>Компоненты магазина</h1>
      <div className="row">
        {(["primary", "secondary", "ghost"] as const).map((t) => (
          <Button key={t} tone={t} onClick={() => setOpen(true)}>
            Кнопка
          </Button>
        ))}
        <Button disabled>Недоступно</Button>
        <Button loading>Сохранить</Button>
        <button
          className="icon-btn"
          aria-label="Поиск"
          onClick={() => setOpen(true)}
        >
          <Icon name="search" />
        </button>
      </div>
      <div className="row">
        <Button className="small" onClick={() => setOpen(true)}>
          Малая кнопка
        </Button>
        <span className="badge">Хит</span>
        <span className="badge green">Выгода от 5 уп.</span>
        <span className="badge purple">Супервыгода от 10 уп.</span>
        <Stepper value={n} onChange={setN} />
      </div>
      <label className="field">
        <small>Ширина, см</small>
        <input type="number" defaultValue="15" />
      </label>
      <SelectField
        label="Материал"
        value={v}
        onChange={setV}
        options={[
          { value: "1", label: "Прозрачный" },
          { value: "2", label: "Белый" },
        ]}
      />
      <div className="row">
        <button
          className={"chip " + (checked ? "selected" : "")}
          onClick={() => setChecked(!checked)}
        >
          С клапаном
        </button>
        <button className="segment" disabled>
          Недоступный вариант
        </button>
        <Checkbox.Root
          className="chip"
          checked={checked}
          onCheckedChange={(x) => setChecked(x === true)}
        >
          Согласие <Checkbox.Indicator>✓</Checkbox.Indicator>
        </Checkbox.Root>
      </div>
      <RadioGroup.Root defaultValue="a" className="row">
        {["a", "b"].map((m, i) => (
          <RadioGroup.Item key={m} value={m} className="chip">
            {i ? "Доставка" : "Самовывоз"}{" "}
            <RadioGroup.Indicator>✓</RadioGroup.Indicator>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <Accordion.Root type="single" collapsible>
        <Accordion.Item value="promo">
          <Accordion.Header>
            <Accordion.Trigger>Промокод</Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content>
            <input className="field" placeholder="Введите промокод" />
          </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
      <Tabs.Root defaultValue="info">
        <Tabs.List className="row">
          <Tabs.Trigger className="chip" value="info">
            Описание
          </Tabs.Trigger>
          <Tabs.Trigger className="chip" value="specs">
            Характеристики
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="info">Воздушно-пузырчатый пакет</Tabs.Content>
        <Tabs.Content value="specs">Материал — ПВД</Tabs.Content>
      </Tabs.Root>
      <div className="skeleton" aria-label="Загрузка" />
      <Overlay
        open={open}
        onClose={() => setOpen(false)}
        title="Выбрать вариант"
      >
        <Button onClick={() => setOpen(false)}>Готово</Button>
      </Overlay>
    </div>
  );
}
