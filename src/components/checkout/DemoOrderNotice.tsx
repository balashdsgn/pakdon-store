export function DemoOrderNotice() {
  if (process.env.NEXT_PUBLIC_DEMO !== "true") return null;
  return (
    <aside className="ck-demo-notice" aria-label="Демонстрационный режим">
      <strong>Демо-версия: заказ не будет передан в работу.</strong> Позвоните{" "}
      <a href="tel:+78633224408">+7 (863) 322-44-08</a>
    </aside>
  );
}
