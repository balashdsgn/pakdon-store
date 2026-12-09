"use client";
import dynamic from "next/dynamic";
import { MapPreview } from "./MapPreview";
import { useMemo, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import type { Factory, PickupPoint } from "@/lib/api/types";
import {
  allowedPayments,
  carrierCodes,
  deliveryCodes,
  type CheckoutValues,
  type DeliveryMethod,
} from "@/lib/schemas/checkout";
import { Checkbox } from "@/components/ui/Checkbox";
import { Field } from "@/components/ui/Field";
import { Overlay } from "@/components/ui/Overlay";
import { Radio, RadioGroup } from "@/components/ui/Radio";
import { useDialog } from "@/components/ui/state";
import type { MapLocation } from "./AddressMap";
import { MethodContent } from "./MethodContent";
import CustomerFields, { TextField } from "./CustomerFields";
import MethodCards, {
  carrierLabels,
  CheckoutIcon,
  deliveryLabels,
} from "./MethodCards";
import { typo } from "@/lib/format/typo";

const AddressMap = dynamic(() => import("./AddressMap"), {
  ssr: false,
  loading: () => (
    <div className="ck-map" role="status" aria-label="Загружаем карту">
      <MapPreview />
    </div>
  ),
});
const mappedAddresses = [
  {
    address: "Ростов-на-Дону, ул. Большая Садовая, 46",
    coords: [47.2197, 39.7072],
  },
  { address: "Ростов-на-Дону, просп. Стачки, 25", coords: [47.2048, 39.6571] },
  { address: "Краснодар, ул. Красная, 100", coords: [45.0353, 38.9756] },
  { address: "Краснодар, ул. Сормовская, 204/2", coords: [45.0428, 39.0716] },
];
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
  const [method, carrier, pointId, factoryId, address] = useWatch({
    control,
    name: ["deliveryMethod", "carrier", "pointId", "factoryId", "address"],
  });
  const [which, setWhich] = useState<"closed" | "carrier" | "address">(
      "closed",
    ),
    [search, setSearch] = useState(""),
    [mapView, setMapView] = useState(false);
  const filtered = useMemo(
    () => points.filter((p) => carrier === "all" || p.carrier === carrier),
    [points, carrier],
  );
  const pickup = method === "pickup_point",
    factory = method === "factory_pickup";
  const point = points.find((p) => p.id === pointId),
    plant = factories.find((p) => p.id === factoryId);
  const list = useMemo<MapLocation[]>(() => {
    if (factory)
      return factories.map((f) => ({
        id: f.id,
        label: f.city,
        badge: "factory" as const,
        address: f.address,
        coords: f.coords,
        route: f.yandexUrl,
      }));
    if (pickup)
      return filtered.map((p) => ({
        id: p.id,
        label: carrierLabels[p.carrier],
        badge: p.carrier,
        address: p.address,
        coords: p.coords,
        free: p.freeDelivery,
      }));
    const suggestion = mappedAddresses.find((p) => p.address === address);
    return suggestion
      ? [
          {
            id: "courier",
            label: "Адрес доставки",
            address: suggestion.address,
            coords: [suggestion.coords[0]!, suggestion.coords[1]!],
          },
        ]
      : [];
  }, [factory, pickup, factories, filtered, address]);
  const selected = factory ? factoryId : pointId;
  const setMethod = (v: DeliveryMethod) => {
    setValue("deliveryMethod", v, { shouldValidate: true });
    if (!allowedPayments(v).includes(getValues("paymentMethod"))) {
      setValue("paymentMethod", "card");
      toast("Для ПВЗ выбрана оплата по карте");
    }
    if (v === "pickup_point") setValue("payOnPickup", false);
  };
  const pick = (id: string) => {
    if (factory || pickup) {
      setValue(factory ? "factoryId" : "pointId", id, { shouldValidate: true });
      setWhich("closed");
    }
  };
  const openAddress = () => {
    setSearch("");
    setMapView(false);
    setWhich("address");
  };
  const shown = list.filter((p) =>
    (p.label + " " + p.address)
      .toLowerCase()
      .includes(search.toLowerCase().trim()),
  );
  const title = factory ? "Адрес завода" : "Адрес ПВЗ";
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
          <button
            className="ck-select-row"
            type="button"
            onClick={() => setWhich("carrier")}
          >
            <span>
              Служба доставки<small>{carrierLabels[carrier]}</small>
            </span>
            <CheckoutIcon name="chevron" />
          </button>
        )}
        {(factory || pickup) && (
          <>
            <button
              className="ck-select-row"
              type="button"
              id={factory ? "ck-factoryId" : "ck-pointId"}
              data-invalid={!!(errors.pointId && pickup)}
              aria-describedby={
                errors.pointId && pickup ? "ck-point-error" : undefined
              }
              onClick={openAddress}
            >
              <span>
                {factory ? "Адрес завода" : "Адрес пункта выдачи заказов"}
                {(factory ? plant : point) && (
                  <small>
                    {typo(factory ? plant?.address : point?.address)}
                  </small>
                )}
              </span>
              <CheckoutIcon name="chevron" />
            </button>
            {pickup && errors.pointId && (
              <small role="alert" id="ck-point-error" className="ck-error">
                {errors.pointId.message}
              </small>
            )}
          </>
        )}
        {!factory && !pickup && (
          <>
            <TextField
              name="address"
              title="Адрес доставки"
              required
              autoComplete="off"
            />
            <TextField name="apartment" title="Квартира или офис" />
            <TextField name="driverComment" title="Комментарий для водителя" />
          </>
        )}
        <AddressMap
          locations={factory ? list.filter((p) => p.id === selected) : list}
          selected={selected}
          onPick={pick}
          factory={factory}
          onFilter={
            factory
              ? openAddress
              : pickup
                ? () => setWhich("carrier")
                : undefined
          }
          filterLabel={
            pickup ? "Фильтр служб доставки" : "Выбрать адрес завода"
          }
        />
        {factory && plant && (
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
        )}
        {!factory && !pickup && (
          <p className="ck-note">
            По Ростову-на-Дону и Краснодару доставим за 3 дня.{" "}
            {shippingCost === 0
              ? "Доставка бесплатная."
              : "В этих городах доставка бесплатна от 10 000 ₽. Стоимость доставки по вашему адресу уточнит менеджер."}
          </p>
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
      <Overlay
        title="Служба доставки"
        open={which === "carrier"}
        onClose={() => setWhich("closed")}
      >
        <div className="ck-modal-body">
          <div className="ck-carrier-grid">
            {(["all", ...carrierCodes] as const).map((c) => (
              <button
                type="button"
                className={"ck-chip" + (c === carrier ? " selected" : "")}
                aria-pressed={c === carrier}
                key={c}
                onClick={() => {
                  setValue("carrier", c);
                  if (c !== "all" && point && point.carrier !== c)
                    setValue("pointId", "");
                  setWhich("closed");
                }}
              >
                {carrierLabels[c]}
              </button>
            ))}
          </div>
        </div>
      </Overlay>
      <Overlay
        placement={pickup ? "full" : "dialog"}
        title={title}
        open={which === "address"}
        onClose={() => setWhich("closed")}
      >
        <div
          className={
            "ck-modal-body ck-address-sheet" +
            (pickup ? " ck-pickup-sheet" : " ck-factory-sheet")
          }
        >
          {pickup && (
            <Field
              label="Поиск по адресу"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          )}
          {shown.length === 0 ? (
            <p>
              Пункты выдачи не найдены. Проверьте адрес или выберите другую
              службу.
            </p>
          ) : mapView ? (
            <AddressMap
              locations={shown}
              selected={selected}
              onPick={pick}
              factory={factory}
            />
          ) : (
            <RadioGroup
              className="ck-location-list"
              label={title}
              name="ck-location"
              value={selected}
              onValueChange={pick}
            >
              {shown.map((p) => (
                <Radio
                  key={p.id}
                  className="ck-location"
                  value={p.id}
                  onClick={() => {
                    if (p.id === selected) pick(p.id);
                  }}
                >
                  <span>
                    <span className="ck-location-address">
                      {typo(pickup ? p.label + ", " + p.address : p.address)}
                    </span>
                    {pickup && (
                      <small className={p.free ? "free" : "at-cost"}>
                        {p.free
                          ? "Бесплатная доставка"
                          : "Стоимость доставки уточняйте у менеджера"}
                      </small>
                    )}
                  </span>
                </Radio>
              ))}
            </RadioGroup>
          )}
          {shown.length > 0 && (
            <button
              className="ck-button"
              type="button"
              onClick={() => setMapView(!mapView)}
            >
              {mapView ? "Выбрать из списка" : "Выбрать на карте"}
            </button>
          )}
        </div>
      </Overlay>
    </section>
  );
}
