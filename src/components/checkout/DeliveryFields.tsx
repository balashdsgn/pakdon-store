"use client";
import dynamic from "next/dynamic";
import { MapPreview } from "./MapPreview";
import { useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import type { Factory, PickupPoint } from "@/lib/api/types";
import {
  allowedPayments,
  deliveryCodes,
  type CheckoutValues,
  type DeliveryMethod,
} from "@/lib/schemas/checkout";
import { Checkbox } from "@/components/ui/Checkbox";
import { SelectField } from "@/components/ui/SelectField";
import { TransitionField } from "@/components/ui/TransitionField";
import { useDialog } from "@/components/ui/state";
import { MethodContent } from "./MethodContent";
import CustomerFields, { TextField } from "./CustomerFields";
import MethodCards, { carrierLabels, deliveryLabels } from "./MethodCards";
import { typo } from "@/lib/format/typo";

const AddressMap = dynamic(() => import("./AddressMap"), {
  ssr: false,
  loading: () => (
    <div className="ck-map" role="status" aria-label="Загружаем карту">
      <MapPreview />
    </div>
  ),
});
const DeliveryMapDialog = dynamic(() => import("./DeliveryMapDialog"), {
  ssr: false,
  loading: () => (
    <span className="ck-sr" role="status">
      Загружаем карту…
    </span>
  ),
});

export default function DeliveryFields({
  factories,
  points,
  shippingCost,
}: {
  factories: Factory[];
  points: PickupPoint[];
  shippingCost: number | null;
}) {
  const {
      control,
      setValue,
      getValues,
      formState: { errors },
    } = useFormContext<CheckoutValues>(),
    { toast } = useDialog();
  const [method, pointId, factoryId, address] = useWatch({
    control,
    name: ["deliveryMethod", "pointId", "factoryId", "address"],
  });
  const [mapOpen, setMapOpen] = useState(false);
  const pickup = method === "pickup_point",
    factory = method === "factory_pickup";
  const point = points.find((p) => p.id === pointId),
    plant = factories.find((p) => p.id === factoryId);
  const selectFactory = (id: string) =>
    setValue("factoryId", id, { shouldValidate: true });
  const setMethod = (v: DeliveryMethod) => {
    setValue("deliveryMethod", v, { shouldValidate: true });
    if (!allowedPayments(v).includes(getValues("paymentMethod"))) {
      setValue("paymentMethod", "card");
      toast("Для ПВЗ выбрана оплата по карте");
    }
    if (v === "pickup_point") setValue("payOnPickup", false);
  };
  return (
    <section className="ck-panel ck-method-panel">
      <h2>Способ получения</h2>
      <MethodCards
        name="delivery"
        legend="Способ получения"
        labels={deliveryLabels}
        values={deliveryCodes}
        selected={method}
        onChange={setMethod}
      />
      <MethodContent method={method}>
        {pickup && (
          <TransitionField
            id="ck-pointId"
            label="Выбрать ПВЗ"
            filledLabel="ПВЗ"
            value={
              point && typo(carrierLabels[point.carrier] + ", " + point.address)
            }
            error={errors.pointId?.message}
            aria-haspopup="dialog"
            aria-expanded={mapOpen}
            onClick={() => setMapOpen(true)}
          />
        )}
        {factory && (
          <SelectField
            id="ck-factoryId"
            label="Адрес завода"
            options={factories.map((f) => ({
              value: f.id,
              label: typo(f.address),
            }))}
            value={factoryId}
            onChange={selectFactory}
            error={errors.factoryId?.message}
          />
        )}
        {factory && plant && (
          <>
            <AddressMap
              locations={[
                {
                  id: plant.id,
                  label: plant.city,
                  address: plant.address,
                  coords: plant.coords,
                  badge: "factory",
                },
              ]}
              selected={plant.id}
              onPick={selectFactory}
              factory
            />
            <p className="ck-note">
              Пн–Пт 9:00–17:00, Сб–Вс выходной.{" "}
              <a
                href={
                  "https://yandex.ru/maps/?rtext=~" +
                  plant.coords.join(",") +
                  "&rtt=auto"
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Построить маршрут
              </a>
            </p>
          </>
        )}
        {method === "courier" && (
          <>
            <TextField
              name="address"
              title="Адрес доставки"
              required
              autoComplete="off"
            />
            <TransitionField
              id="ck-address-map"
              label="Выбрать на карте"
              aria-haspopup="dialog"
              aria-expanded={mapOpen}
              onClick={() => setMapOpen(true)}
            />
            <TextField name="apartment" title="Квартира или офис" />
            <TextField name="driverComment" title="Комментарий для водителя" />
            <p className="ck-note">
              По Ростову-на-Дону и Краснодару доставим за 3 дня.{" "}
              {shippingCost === 0
                ? "Доставка бесплатная."
                : "В этих городах доставка бесплатна от 10 000 ₽. Стоимость доставки по вашему адресу уточнит менеджер."}
            </p>
          </>
        )}
      </MethodContent>
      <div className="ck-fields">
        <CustomerFields />
        <Controller
          name="consent"
          control={control}
          render={({ field }) => (
            <Checkbox
              name={field.name}
              ref={field.ref}
              onBlur={field.onBlur}
              checked={field.value}
              onCheckedChange={field.onChange}
              error={errors.consent?.message}
              label={
                <>
                  Я даю{" "}
                  <a
                    href="/personal-data"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    согласие на обработку персональных данных
                  </a>{" "}
                  в соответствии с{" "}
                  <a href="/privacy" target="_blank" rel="noopener noreferrer">
                    политикой обработки персональных данных
                  </a>
                  .
                </>
              }
            />
          )}
        />
      </div>
      {mapOpen && (
        <DeliveryMapDialog
          points={pickup ? points : undefined}
          selected={pickup ? pointId : address}
          onClose={() => setMapOpen(false)}
          onConfirm={(id) => {
            if (pickup) {
              const chosen = points.find((p) => p.id === id);
              if (!chosen) return;
              setValue("carrier", chosen.carrier);
              setValue("pointId", id, { shouldValidate: true });
            } else {
              setValue("address", id, {
                shouldValidate: true,
                shouldDirty: true,
              });
            }
            setMapOpen(false);
          }}
        />
      )}
    </section>
  );
}
