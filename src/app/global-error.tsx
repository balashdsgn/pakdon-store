"use client";
import { ErrorView } from "@/components/ui/ErrorView";
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="ru">
      <body>
        <main>
          <ErrorView reset={reset} />
        </main>
      </body>
    </html>
  );
}
