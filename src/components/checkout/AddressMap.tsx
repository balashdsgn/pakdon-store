"use client";
import Image from "next/image";
import type { CarrierCode } from "@/lib/api/types";
import { MapPreview } from "./MapPreview";
import { useDialog } from "@/components/ui/state";
import {
  nearestFirst,
  previewPosition,
  type Coordinates,
} from "@/lib/checkout/locations";
import { useEffect, useRef, useState } from "react";
import { CheckoutIcon } from "./MethodCards";
import { typo } from "@/lib/format/typo";

export interface MapLocation {
  id: string;
  label: string;
  badge?: "factory" | CarrierCode;
  address: string;
  coords: Coordinates;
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
const xy = ([latitude, longitude]: Coordinates): Coordinate => [
  longitude,
  latitude,
];
const userLabel = "Вы здесь";
export default function AddressMap({
  locations,
  selected,
  onPick,
  factory = false,
  hidden = false,
  position,
  followUser = false,
  onLocate,
}: {
  locations: MapLocation[];
  selected?: string;
  onPick: (id: string) => void;
  factory?: boolean;
  hidden?: boolean;
  position?: Coordinates;
  followUser?: boolean;
  onLocate?: (position: Coordinates) => void;
}) {
  const { toast } = useDialog();
  const area = useRef<HTMLDivElement>(null),
    mount = useRef<HTMLDivElement>(null),
    liveMap = useRef<YMapInstance | null>(null);
  const [visible, setVisible] = useState(false),
    [interactive, setInteractive] = useState(false),
    [focused, setFocused] = useState(""),
    [locating, setLocating] = useState(false);
  const current = locations.find((p) => p.id === focused);
  const selectedPoint = locations.find((p) => p.id === selected);
  const center =
    (followUser && position) || selectedPoint?.coords || locations[0]?.coords;
  const userPin = position && center && previewPosition(position, center);
  const pick = factory ? setFocused : onPick;
  const pickRef = useRef(pick);
  const latestSelection = useRef(selected);
  useEffect(() => {
    pickRef.current = pick;
    latestSelection.current = selected;
  }, [pick, selected]);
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
    if (!visible || !key || !target || !center) return;
    let alive = true,
      local: YMapInstance | undefined;
    void loadApi(key)
      .then((api) => {
        if (!alive) return;
        local = new api.YMap(target, {
          mode: "raster",
          location: {
            center: xy(center),
            zoom: selected || followUser ? 14 : 11,
          },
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
          if (!factory)
            pin.setAttribute("aria-pressed", String(location.id === selected));
          pin.onclick = () => pickRef.current(location.id);
          local.addChild(
            new api.YMapMarker({ coordinates: xy(location.coords) }, pin),
          );
        }
        if (position) {
          const user = document.createElement("span");
          user.className = "ck-user-pin";
          const text = document.createElement("span");
          text.textContent = userLabel;
          user.append(text);
          local.addChild(
            new api.YMapMarker({ coordinates: xy(position) }, user),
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
  }, [visible, signature, selected, position, followUser, center, factory]);

  function locate() {
    function fail() {
      if (!area.current) return;
      setLocating(false);
      toast("Не удалось определить местоположение", {
        tone: "danger",
        duration: 4500,
      });
    }
    if (!navigator.geolocation) return fail();
    setLocating(true);
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (!area.current) return;
          setLocating(false);
          if (selected !== latestSelection.current) return;
          const origin: Coordinates = [coords.latitude, coords.longitude];
          if (factory) {
            const nearest = nearestFirst(locations, origin)[0];
            if (nearest) {
              setFocused(nearest.id);
              liveMap.current?.setLocation({
                center: xy(nearest.coords),
                zoom: 14,
              });
            }
          } else {
            onLocate?.(origin);
          }
        },
        fail,
        { timeout: 6000, maximumAge: 60_000 },
      );
    } catch {
      fail();
    }
  }

  return (
    <div
      className="ck-map"
      role="region"
      ref={area}
      hidden={hidden}
      aria-label="Карта адресов"
      data-selected={!!selectedPoint}
    >
      <MapPreview />
      <div
        ref={mount}
        className={"ck-map-live" + (interactive ? " active" : "")}
      />
      {!interactive && center && (
        <div className="ck-pins">
          {locations.map((p, i) => {
            const asset = mapPin(p);
            const style = factory
              ? undefined
              : previewPosition(p.coords, center);
            if (style === null) return null;
            return (
              <button
                type="button"
                className={
                  "ck-pin" +
                  (factory ? " pin-" + i : "") +
                  (p.id === selected ? " selected" : "")
                }
                style={style}
                data-asset={asset.name}
                key={p.id}
                onClick={() => pick(p.id)}
                aria-pressed={factory ? undefined : p.id === selected}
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
          {userPin && (
            <span className="ck-user-pin" style={userPin}>
              <span>{userLabel}</span>
            </span>
          )}
        </div>
      )}
      <button
        type="button"
        className="ck-map-control locate"
        onClick={locate}
        disabled={locating}
        aria-busy={locating}
        aria-label={factory ? "Найти ближайший адрес" : "Моё местоположение"}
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
            Выбрать завод
          </button>
        </div>
      )}
    </div>
  );
}
