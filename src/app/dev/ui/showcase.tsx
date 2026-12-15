"use client";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { Icon, iconNames } from "@/components/ui/Icon";
import { Overlay } from "@/components/ui/Overlay";
import { SelectField } from "@/components/ui/SelectField";
import { Stepper } from "@/components/ui/Stepper";
import { useDialog } from "@/components/ui/state";
import { Field } from "@/components/ui/Field";
import { TransitionField } from "@/components/ui/TransitionField";
import { PhoneField } from "@/components/ui/PhoneField";
import { Checkbox } from "@/components/ui/Checkbox";
import { Radio, RadioGroup } from "@/components/ui/Radio";
import { Accordion } from "@/components/ui/Accordion";
export function Showcase() {
  return (
    <div className="surface ui-showcase">
      <h1>Компоненты магазина</h1>
      <ControlExamples profile="desktop" />
      <ControlExamples profile="mobile" />
    </div>
  );
}
function ControlExamples({ profile }: { profile: "desktop" | "mobile" }) {
  const [dialog, setDialog] = useState(false),
    [n, setN] = useState(1),
    [material, setMaterial] = useState("clear"),
    [checked, setChecked] = useState(true),
    [radio, setRadio] = useState("pickup"),
    [phone, setPhone] = useState("");
  const { toast } = useDialog();
  return (
    <div className={"ui-profile ui-profile-" + profile}>
      <h2>{profile === "desktop" ? "Десктоп" : "Телефон"}</h2>
      <section>
        <h3>Кнопки</h3>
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
          <Button className="example-hover" onClick={() => setDialog(true)}>
            Наведение
          </Button>
          <Button className="example-pressed" onClick={() => setDialog(true)}>
            Нажатие
          </Button>
          <Button className="example-focused" onClick={() => setDialog(true)}>
            Фокус
          </Button>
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
        <h3>Поля</h3>
        <Field label="Ширина, см" />
        <Field label="Длина, см" defaultValue="20" />
        <Field label="Ширина клапана" error="Введите число от 1 до 10" />
        <Field label="Артикул" disabled />
        <TransitionField label="Выбрать ПВЗ" onClick={() => setDialog(true)} />
        <TransitionField
          label="Выбрать ПВЗ"
          filledLabel="ПВЗ"
          value="СДЭК, ул. Ленина, 43"
          onClick={() => setDialog(true)}
        />
        <PhoneField label="Телефон" value={phone} onValueChange={setPhone} />
      </section>
      <section>
        <h3>Выбор</h3>
        <Checkbox
          label="Только в наличии"
          checked={checked}
          onCheckedChange={setChecked}
        />
        <Checkbox
          label="Недоступно"
          checked={false}
          onCheckedChange={() => {}}
          disabled
        />
        <Checkbox
          label="Согласие на обработку данных"
          checked={false}
          onCheckedChange={setChecked}
          error="Подтвердите согласие"
        />
        <RadioGroup label="Получение" value={radio} onValueChange={setRadio}>
          <Radio value="pickup">Самовывоз</Radio>
          <Radio value="pvz">Пункт выдачи</Radio>
          <Radio value="delivery" disabled>
            Доставка заводом
          </Radio>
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
        <h3>Товар и корзина</h3>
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
        <div className="skeleton" role="status" aria-label="Загрузка" />
      </section>
      {profile === "desktop" && (
        <section className="ui-icons">
          <h3>Иконки</h3>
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
      )}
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
