"use client";
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Dialog } from "radix-ui";
import { Icon } from "@/components/ui/Icon";
import { Radio, RadioGroup } from "@/components/ui/Radio";
import { TransitionField } from "@/components/ui/TransitionField";
import type { CarrierCode, PickupPoint } from "@/lib/api/types";
import { carrierCodes } from "@/lib/schemas/checkout";
import { typo } from "@/lib/format/typo";
import { nearestFirst, type Coordinates } from "@/lib/checkout/locations";
import AddressMap, { type MapLocation } from "./AddressMap";
import { carrierLabels } from "./MethodCards";
import "@/styles/delivery-map.css";

const courierAddresses: { address: string; coords: Coordinates }[] = [
  {
    address: "Ростов-на-Дону, ул. Большая Садовая, 46",
    coords: [47.2197, 39.7072],
  },
  { address: "Ростов-на-Дону, просп. Стачки, 25", coords: [47.2048, 39.6571] },
  { address: "Краснодар, ул. Красная, 100", coords: [45.0353, 38.9756] },
  { address: "Краснодар, ул. Сормовская, 204/2", coords: [45.0428, 39.0716] },
];
type View = "map" | "carriers" | "addresses";
type Destination = MapLocation & { badge?: CarrierCode };

// These options immediately exit the list on selection. Move focus only
// with arrows so keyboard users can reach every row before confirming.
function browseOptions(event: KeyboardEvent<HTMLDivElement>) {
  const target = event.target;
  if (!(target instanceof HTMLElement) || !target.matches('[role="radio"]'))
    return;
  const keys = [
    "ArrowDown",
    "ArrowRight",
    "ArrowUp",
    "ArrowLeft",
    "Home",
    "End",
    "Enter",
  ];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  event.stopPropagation();
  if (event.key === "Enter") {
    target.click();
    return;
  }
  const options = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]'),
  );
  const step = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
  const index =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? options.length - 1
        : (options.indexOf(target) + step + options.length) % options.length;
  options[index]?.focus();
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function destinationLabel(place: Destination) {
  return place.badge ? place.label + ", " + place.address : place.address;
}

export default function DeliveryMapDialog({
  points,
  selected,
  onConfirm,
  onClose,
}: {
  points?: PickupPoint[];
  selected: string;
  onConfirm: (id: string) => void;
  onClose: () => void;
}) {
  const title = points ? "Выбрать ПВЗ" : "Адрес доставки";
  const addressLabel = points ? "Адрес ПВЗ" : "Адрес доставки";
  const [view, setView] = useState<View>("map");
  const [query, setQuery] = useState("");
  // Draft selections belong to this dialog only. Closing it must leave the order intact.
  const [draft, setDraft] = useState(selected);
  const [carrier, setCarrier] = useState(
    () => points?.find((p) => p.id === selected)?.carrier,
  );
  const [position, setPosition] = useState<Coordinates>();
  const [followUser, setFollowUser] = useState(false);
  const content = useRef<HTMLDivElement>(null);
  const previous = useRef<View>("map");
  useLayoutEffect(() => {
    if (previous.current === view) return;
    const target =
      view === "map" ? "[data-field=" + previous.current + "]" : "h2";
    content.current
      ?.querySelector<HTMLElement>(target)
      ?.focus({ preventScroll: true });
    previous.current = view;
  }, [view]);

  const destinations: Destination[] = points
    ? points
        .filter((p) => !carrier || p.carrier === carrier)
        .map((p) => ({
          ...p,
          label: carrierLabels[p.carrier],
          badge: p.carrier,
        }))
    : courierAddresses.map((p) => ({
        ...p,
        label: addressLabel,
        id: p.address,
      }));
  const places = position ? nearestFirst(destinations, position) : destinations;
  const chosen = places.find((p) => p.id === draft);
  const terms = normalize(query).split(" ");
  const results = places.filter((p) => {
    const text = normalize(destinationLabel(p));
    return terms.every((part) => text.includes(part));
  });

  function pick(id: string) {
    const place = places.find((p) => p.id === id);
    if (!place) return;
    setCarrier(place.badge);
    setDraft(place.id);
    setFollowUser(false);
    setView("map");
  }

  function chooseCarrier(code: string) {
    const next = carrierCodes.find((c) => c === code);
    if (next !== carrier) {
      setDraft("");
      setCarrier(next);
      setFollowUser(false);
    }
    setView("map");
  }

  const map = view === "map";
  const back = () => setView("map");
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          ref={content}
          className="ck-destination"
          data-view={view}
          aria-label={title}
          aria-labelledby={undefined}
          aria-describedby={undefined}
          onEscapeKeyDown={(event) => {
            if (!map) {
              event.preventDefault();
              back();
            }
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            document
              .getElementById(points ? "ck-pointId" : "ck-address-map")
              ?.focus({ preventScroll: true });
          }}
        >
          <header className="ck-destination-head">
            {!map && (
              <button
                type="button"
                className="ck-destination-back"
                aria-label="Назад"
                onClick={back}
              >
                <Icon name="left" />
              </button>
            )}
            <Dialog.Title tabIndex={-1}>
              {map ? title : addressLabel}
            </Dialog.Title>
            <Dialog.Close
              type="button"
              className="ck-destination-close"
              aria-label="Закрыть"
            >
              <Icon name="close" />
            </Dialog.Close>
          </header>
          {/* Keep a pending location request alive when the buyer opens a list. */}
          <AddressMap
            hidden={!map}
            locations={places}
            selected={chosen?.id}
            onPick={pick}
            position={position}
            followUser={followUser}
            onLocate={(coords) => {
              setPosition(coords);
              setFollowUser(true);
            }}
          />
          {map ? (
            <div className="ck-destination-panel">
              <div className="ck-destination-fields">
                {points && (
                  <TransitionField
                    label="Служба доставки"
                    data-field="carriers"
                    value={carrier && carrierLabels[carrier]}
                    onClick={() => setView("carriers")}
                  />
                )}
                <TransitionField
                  label={addressLabel}
                  data-field="addresses"
                  value={typo(chosen?.address)}
                  onClick={() => {
                    setQuery("");
                    setView("addresses");
                  }}
                />
              </div>
              <button
                type="button"
                className="ck-button"
                disabled={!chosen}
                onClick={() => chosen && onConfirm(chosen.id)}
              >
                Готово
              </button>
            </div>
          ) : view === "carriers" ? (
            <RadioGroup
              className="ck-location-list"
              onKeyDownCapture={browseOptions}
              label="Служба доставки"
              value={carrier ?? ""}
              onValueChange={chooseCarrier}
            >
              {carrierCodes.map((code) => (
                <Radio
                  key={code}
                  className="ck-location"
                  value={code}
                  onClick={() => {
                    if (code === carrier) back();
                  }}
                >
                  {carrierLabels[code]}
                </Radio>
              ))}
            </RadioGroup>
          ) : (
            <>
              <label className="ck-destination-search">
                <Icon name="search" size={16} />
                <input
                  type="search"
                  placeholder={
                    points
                      ? "СДЭК, г. Ростов-на-Дону, ул. Ленина, 43"
                      : "Город, улица, дом"
                  }
                  aria-label={
                    points ? "Поиск по службе и адресу" : "Поиск по адресу"
                  }
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              {results.length ? (
                <RadioGroup
                  className="ck-location-list"
                  onKeyDownCapture={browseOptions}
                  label={addressLabel}
                  value={draft}
                  onValueChange={pick}
                >
                  {results.map((p) => (
                    <Radio
                      key={p.id}
                      className="ck-location"
                      value={p.id}
                      onClick={() => {
                        if (p.id === draft) pick(p.id);
                      }}
                    >
                      {typo(destinationLabel(p))}
                    </Radio>
                  ))}
                </RadioGroup>
              ) : (
                <p role="status">
                  {points
                    ? "Пункты выдачи не найдены. Проверьте адрес или выберите другую службу."
                    : "Адрес не найден. Введите его в форме заказа."}
                </p>
              )}
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
