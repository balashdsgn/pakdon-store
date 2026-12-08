import type { ReactNode } from "react";
import { catalog } from "@/lib/api/catalog";
import { UiProvider } from "@/components/ui";
import { InteractionModality } from "@/components/ui/InteractionModality";
import { CartHydration } from "@/store/cart";
import { PageTransition } from "./PageTransition";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { Navigation } from "./Navigation";
import { Dialogs } from "./Dialogs";
import { FloatingActions } from "./FloatingActions";
export async function Shell({ children }: { children: ReactNode }) {
  const [categories, contacts] = await Promise.all([
    catalog.getCategories(),
    catalog.getContacts(),
  ]);
  return (
    <UiProvider>
      <CartHydration />
      <InteractionModality />
      <a href="#main" className="skip">
        Перейти к содержанию
      </a>
      <Header categories={categories} contacts={contacts} />
      <div className="site-grid">
        <aside className="side" aria-label="Разделы каталога">
          <Navigation categories={categories} contacts={contacts} />
        </aside>
        <main id="main">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
      <Footer contacts={contacts} />
      <FloatingActions />
      <Dialogs contacts={contacts} />
    </UiProvider>
  );
}
