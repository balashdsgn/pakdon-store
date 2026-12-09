"use client";
import Image from "next/image";
import type { CarrierCode } from "@/lib/api/types";
import { MapPreview } from "./MapPreview";
import { useEffect, useRef, useState } from "react";
import { CheckoutIcon } from "./MethodCards";
import { typo } from "@/lib/format/typo";

export interface MapLocation {
  id: string;
  label: string;
  badge?: "factory" | CarrierCode;
  address: string;
  coords: [number, number];
  free?: boolean;
  route?: string;
}
const pinAssets = {
  cdek: { name: "cdek", width: 79, height: 31 },
  dellin: { name: "dellin", width: 111, height: 31 },
  ozon: { name: "ozon", width: 107, height: 38 },
  factory: { name: "factory", width: 138, height: 38 },
  point: { name: "point", width: 33, height: 38 },
};
function mapPin(location: MapLocation) {
  const badge = location.badge;
  const asset =
    badge === "cdek" ||
    badge === "dellin" ||
    badge === "ozon" ||
    badge === "factory"
      ? pinAssets[badge]
      : pinAssets.point;
  return {
    ...asset,
    src:
      asset.name === "factory"
        ? "/images/checkout/map-pin-factory-2x.webp"
        : `/images/checkout/map-pin-${asset.name}.svg`,
  };
}
type Coordinate = [number, number];
interface YMapInstance {
  addChild(entity: unknown): void;
  destroy(): void;
  setLocation(location: { center: Coordinate; zoom: number }): void;
}
interface YMapApi {
  ready: Promise<void>;
  YMap: new (
    el: HTMLElement,
    options: { mode: "raster"; location: { center: Coordinate; zoom: number } },
  ) => YMapInstance;
  YMapDefaultSchemeLayer: new (options: object) => unknown;
  YMapDefaultFeaturesLayer: new (options: object) => unknown;
  YMapMarker: new (
    options: { coordinates: Coordinate },
    el: HTMLElement,
  ) => unknown;
}
declare global {
  interface Window {
    ymaps3?: YMapApi;
  }
}
let library: Promise<YMapApi> | undefined;
function loadApi(key: string): Promise<YMapApi> {
  if (library) return library;
  library = new Promise<YMapApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      library = undefined;
      reject(new Error("map"));
    };
    const timer = setTimeout(fail, 9000);
    script.async = true;
    script.src =
      "https://api-maps.yandex.ru/v3/?lang=ru_RU&apikey=" +
      encodeURIComponent(key);
    script.onload = () => {
      const api = window.ymaps3;
      if (!api) {
        fail();
        return;
      }
      void api.ready.then(() => {
        clearTimeout(timer);
        resolve(api);
      }, fail);
    };
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return library;
}
const xy = (point: MapLocation): Coordinate => [
  point.coords[1],
  point.coords[0],
];
export default function AddressMap({
  locations,
  selected,
  onPick,
  onFilter,
  filterLabel = "Выбрать адрес",
  factory = false,
}: {
  locations: MapLocation[];
  selected?: string;
  onPick: (id: string) => void;
  onFilter?: () => void;
  filterLabel?: string;
  factory?: boolean;
}) {
  const area = useRef<HTMLDivElement>(null),
    mount = useRef<HTMLDivElement>(null),
    liveMap = useRef<YMapInstance | null>(null);
  const [visible, setVisible] = useState(false),
    [interactive, setInteractive] = useState(false),
    [focused, setFocused] = useState(""),
    [hint, setHint] = useState("");
  const current = locations.find((p) => p.id === focused);
  const selectedPoint =
    locations.find((p) => p.id === selected) ?? locations[0];
  const signature = JSON.stringify(
    locations.map((p) => [p.id, p.coords, p.label]),
  );
  const locationsRef = useRef(locations);
  useEffect(() => {
    locationsRef.current = locations;
  }, [locations]);
  useEffect(() => {
    const target = area.current;
    if (!target) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_YANDEX_MAPS_API_KEY,
      target = mount.current,
      items = locationsRef.current;
    const center = items.find((p) => p.id === selected) ?? items[0];
    if (!visible || !key || !target || !center) return;
    let alive = true,
      local: YMapInstance | undefined;
    void loadApi(key)
      .then((api) => {
        if (!alive) return;
        local = new api.YMap(target, {
          mode: "raster",
          location: { center: xy(center), zoom: 13 },
        });
        local.addChild(new api.YMapDefaultSchemeLayer({}));
        local.addChild(new api.YMapDefaultFeaturesLayer({}));
        for (const location of items) {
          const pin = document.createElement("button");
          pin.type = "button";
          const asset = mapPin(location);
          pin.className =
            "ck-live-pin" + (location.id === selected ? " selected" : "");
          pin.dataset.asset = asset.name;
          const artwork = document.createElement("img");
          artwork.src = asset.src;
          artwork.width = asset.width;
          artwork.height = asset.height;
          artwork.alt = "";
          pin.append(artwork);
          pin.setAttribute(
            "aria-label",
            location.label + ", " + location.address,
          );
          pin.onclick = () => setFocused(location.id);
          local.addChild(
            new api.YMapMarker({ coordinates: xy(location) }, pin),
          );
        }
        liveMap.current = local;
        setInteractive(true);
      })
      .catch(() => {
        if (alive) setInteractive(false);
      });
    return () => {
      alive = false;
      local?.destroy();
      liveMap.current = null;
      setInteractive(false);
    };
  }, [visible, signature, selected]);
  function locate() {
    if (!navigator.geolocation) {
      setHint("Геолокация недоступна. Выберите адрес из списка.");
      return;
    }
    setHint("Определяем ближайший адрес…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const distance = (p: MapLocation) =>
          (p.coords[0] - coords.latitude) ** 2 +
          (Math.cos((coords.latitude * Math.PI) / 180) *
            (p.coords[1] - coords.longitude)) **
            2;
        const nearest = [...locations].sort(
          (a, b) => distance(a) - distance(b),
        )[0];
        if (nearest) {
          setFocused(nearest.id);
          liveMap.current?.setLocation({ center: xy(nearest), zoom: 14 });
          setHint("Ближайший адрес в списке");
        } else setHint("Для этого адреса пока нет точек на карте.");
      },
      () => setHint("Местоположение недоступно. Выберите адрес из списка."),
      { timeout: 6000, maximumAge: 60_000 },
    );
  }
  const preferred = ["ozon", "dellin", "cdek"]
    .map((code) => locations.find((p) => p.badge === code))
    .filter((p): p is MapLocation => Boolean(p));
  const preview = (preferred.length > 1 ? preferred : locations).slice(0, 5);
  if (selectedPoint && !preview.some((p) => p.id === selectedPoint.id))
    preview[preview.length - 1] = selectedPoint;
  return (
    <div>
      <div
        className="ck-map"
        role="region"
        ref={area}
        aria-label="Карта адресов"
      >
        <MapPreview />
        <div
          ref={mount}
          className={"ck-map-live" + (interactive ? " active" : "")}
        />
        {!interactive && (
          <div className="ck-pins">
            {preview.map((p, i) => {
              const asset = mapPin(p);
              return (
                <button
                  type="button"
                  className={
                    "ck-pin pin-" + i + (p.id === selected ? " selected" : "")
                  }
                  data-asset={asset.name}
                  key={p.id}
                  onClick={() => setFocused(p.id)}
                  aria-label={p.label + ", " + p.address}
                >
                  <Image
                    src={asset.src}
                    loading="eager"
                    width={asset.width}
                    height={asset.height}
                    alt=""
                  />
                </button>
              );
            })}
          </div>
        )}
        {onFilter && (
          <button
            type="button"
            className="ck-map-control filter"
            onClick={onFilter}
            aria-label={filterLabel}
          >
            <CheckoutIcon name="filter" />
          </button>
        )}
        <button
          type="button"
          className="ck-map-control locate"
          onClick={locate}
          aria-label="Найти ближайший адрес"
        >
          <CheckoutIcon name="locate" />
        </button>
        {current && (
          <div className="ck-map-card">
            <button
              aria-label="Закрыть адрес"
              type="button"
              className="ck-map-close"
              onClick={() => setFocused("")}
            >
              ×
            </button>
            <strong>{current.label}</strong>
            <p>{typo(current.address)}</p>
            <button
              className="ck-button"
              type="button"
              onClick={() => {
                onPick(current.id);
                setFocused("");
              }}
            >
              {factory ? "Выбрать завод" : "Заберу здесь"}
            </button>
          </div>
        )}
      </div>
      {hint && (
        <p className="ck-note" role="status">
          {hint}
        </p>
      )}
    </div>
  );
}
