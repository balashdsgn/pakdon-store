import type { CalculatorConfig } from "../schemas/checkout";

const colors = {
  transparent: "прозрачный",
  white: "белый",
  metallic: "металлизированный",
} as const;
const valves = {
  none: "без клапана",
  with: "с клапаном",
  adhesive: "с клапаном и клеевым слоем",
} as const;

export function customProductName(config: CalculatorConfig) {
  return `Пакет ВПП ${config.width}×${config.length}\u00a0см, ${colors[config.color]}, ${valves[config.valve]}, ${config.density}\u00a0г/м²`;
}
