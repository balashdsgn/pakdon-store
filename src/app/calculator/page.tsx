import { RouteTransition } from "@/components/layout/RouteTransition";
import { Breadcrumbs } from "@/components/ui";
import { BagCalculator } from "@/components/calculator/BagCalculator";
import { pageMeta } from "@/lib/seo/metadata";
export const metadata = pageMeta(
  "Калькулятор пакетов ВПП",
  "Рассчитайте стоимость партии пакетов по размерам, клапану, плотности и тиражу.",
  "/calculator",
);
export default function CalculatorPage() {
  return (
    <RouteTransition>
      <>
        <Breadcrumbs items={[{ label: "Калькулятор пакетов" }]} />
        <BagCalculator standalone />
      </>
    </RouteTransition>
  );
}
