"use client";
import { useState } from "react";
import {
  Button,
  IconButton,
  Icon,
  iconNames,
  Overlay,
  SelectField,
  Stepper,
  useDialog,
} from "@/components/ui";
import { Field, PhoneField } from "@/components/ui/Field";
import { Checkbox } from "@/components/ui/Checkbox";
import { Radio, RadioGroup } from "@/components/ui/Radio";
import { Accordion } from "@/components/ui/Accordion";
export function Showcase() {
  const [dialog, setDialog] = useState(false),
    [n, setN] = useState(1),
    [material, setMaterial] = useState("clear"),
    [checked, setChecked] = useState(true),
    [radio, setRadio] = useState("pickup"),
    [phone, setPhone] = useState("");
  const { toast } = useDialog();
  return (
    <div className="surface ui-showcase">
      <h1>Компоненты магазина</h1>
      <section>
        <h2>Кнопки</h2>
        <div className="row">
          {(["primary", "secondary", "ghost"] as const).map((t) => (
            <Button key={t} tone={t} onClick={() => setDialog(true)}>
              {t === "primary"
                ? "Основная"
                : t === "secondary"
                  ? "Второстепенная"
                  : "Без фона"}
            </Button>
          ))}
        </div>
        <div className="row">
          {(["s", "m", "l"] as const).map((size) => (
            <Button key={size} size={size} onClick={() => setDialog(true)}>
              {size.toUpperCase()}
            </Button>
          ))}
        </div>
        <div className="row">
          <Button loading>Сохранить</Button>
          <Button disabled>Недоступно</Button>
          <IconButton
            icon="search"
            label="Поиск"
            onClick={() => setDialog(true)}
          />
        </div>
      </section>
      <section>
        <h2>Поля</h2>
        <Field label="Ширина, см" />
        <Field label="Длина, см" defaultValue="20" />
        <Field label="Ширина клапана" error="Введите число от 1 до 10" />
        <Field label="Артикул" disabled />
        <PhoneField label="Телефон" value={phone} onValueChange={setPhone} />
      </section>
      <section>
        <h2>Выбор</h2>
        <Checkbox
          label="Только в наличии"
          checked={checked}
          onCheckedChange={setChecked}
        />
        <Checkbox
          label="Недоступно"
          checked={false}
          onCheckedChange={() => {}}
          disabled
        />
        <RadioGroup label="Получение" value={radio} onValueChange={setRadio}>
          <Radio value="pickup">Самовывоз</Radio>
          <Radio value="pvz">Пункт выдачи</Radio>
        </RadioGroup>
        <SelectField
          label="Материал"
          value={material}
          onChange={setMaterial}
          options={[
            { value: "clear", label: "Прозрачный" },
            { value: "white", label: "Белый" },
          ]}
        />
      </section>
      <section>
        <h2>Товар и корзина</h2>
        <div className="row">
          <span className="badge">
            <Icon name="fire" size={16} />
            Хит
          </span>
          <span className="badge green">
            <Icon name="thumb-up" size={16} />
            Выгода
          </span>
          <span className="badge purple">
            <Icon name="percent" size={16} />
            Супервыгода
          </span>
        </div>
        <Stepper value={n} onChange={setN} />
        <Accordion title="Промокод">
          <Field label="Введите промокод" />
        </Accordion>
        <div className="row">
          <Button tone="secondary" onClick={() => toast("Изменения сохранены")}>
            Показать уведомление
          </Button>
          <Button tone="secondary" onClick={() => setDialog(true)}>
            Открыть окно
          </Button>
        </div>
        <div className="skeleton" aria-label="Загрузка" />
      </section>
      <section className="ui-icons">
        <h2>Иконки</h2>
        <ul className="ui-icon-list">
          {iconNames.map((name) => (
            <li key={name}>
              <span className="row">
                {[16, 20, 24].map((size) => (
                  <Icon key={size} size={size} name={name} />
                ))}
              </span>
              <small>{name}</small>
            </li>
          ))}
        </ul>
      </section>
      <Overlay
        open={dialog}
        onClose={() => setDialog(false)}
        title="Выбрать вариант"
      >
        <Button onClick={() => setDialog(false)}>Готово</Button>
      </Overlay>
    </div>
  );
}
