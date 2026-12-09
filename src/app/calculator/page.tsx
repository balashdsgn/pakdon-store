import { RouteTransition } from "@/components/layout/RouteTransition";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { WarmPhotoTemplate } from "@/components/ui/WarmPhotoTemplate";
import {
  bagImage,
  bagPhotoProps,
  bagPhotoSources,
} from "@/lib/catalog/bag-photos";
import { defaultConfig } from "@/lib/pricing/calculator";
import { BagCalculator } from "@/components/calculator/BagCalculator";
import { pageMeta } from "@/lib/seo/metadata";
export const metadata = pageMeta(
  "Калькулятор пакетов ВПП",
  "Рассчитайте стоимость партии пакетов по размерам, клапану, плотности и тиражу.",
  "/calculator",
);
export default function CalculatorPage() {
  return (
    <RouteTransition menuPath="/calculator">
      <>
        <Breadcrumbs items={[{ label: "Калькулятор пакетов" }]} />
        <BagCalculator standalone />
        <WarmPhotoTemplate
          photos={bagPhotoSources
            .filter(
              (src) =>
                src !== bagImage(defaultConfig.valve, defaultConfig.color),
            )
            .map((src) => ({ ...bagPhotoProps, src }))}
        />
      </>
    </RouteTransition>
  );
}
