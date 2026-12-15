import type { ReactNode } from "react";
import { catalog } from "@/lib/api/catalog";
import { UiProvider } from "@/components/ui/state";
import { InteractionModality } from "@/components/ui/InteractionModality";
import { CartHydration } from "@/store/cart";
import { PageTransition } from "./PageTransition";
import { ProductSheetStack } from "@/components/product/ProductSheetStack";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { Navigation } from "./Navigation";
import { Dialogs } from "./Dialogs";
import { FloatingActions } from "./FloatingActions";
export async function Shell({
  children,
  checkout,
  sheet,
}: {
  children: ReactNode;
  checkout: ReactNode;
  sheet: ReactNode;
}) {
  const [categories, contacts] = await Promise.all([
    catalog.getCategories(),
    catalog.getContacts(),
  ]);
  const navigation = categories.map(({ slug, name, productCount }) => ({
    slug,
    name,
    productCount,
  }));
  return (
    <UiProvider>
      <CartHydration />
      <InteractionModality />
      <a href="#main" className="skip">
        Перейти к содержанию
      </a>
      <Header categories={navigation} contacts={contacts} />
      <div className="site-grid">
        <aside className="side" aria-label="Разделы каталога">
          <Navigation categories={navigation} contacts={contacts} />
        </aside>
        <main id="main">
          <ProductSheetStack
            base={
              <PageTransition>
                <div className="shop-page-content">{children}</div>
                {checkout}
              </PageTransition>
            }
            outlet={sheet}
            contacts={contacts}
          />
        </main>
      </div>
      <Footer contacts={contacts} />
      <FloatingActions />
      <Dialogs contacts={contacts} />
    </UiProvider>
  );
}
