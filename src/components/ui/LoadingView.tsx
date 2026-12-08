export function LoadingView({
  kind = "catalog",
}: {
  kind?: "catalog" | "product" | "article" | "cart";
}) {
  return (
    <div
      className={"loading-view loading-" + kind}
      role="status"
      aria-busy="true"
    >
      <span className="sr-only">Загрузка страницы</span>
      {kind === "catalog" ? (
        <>
          <div className="skeleton loading-banner" />
          <div className="product-grid">
            {Array.from({ length: 8 }, (_, i) => (
              <div className="skeleton skeleton-product" key={i} />
            ))}
          </div>
        </>
      ) : kind === "product" ? (
        <div className="product-panel">
          <div className="skeleton loading-photo" />
          <div className="stack">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton" />
            ))}
          </div>
        </div>
      ) : (
        <div className="surface stack">
          {kind === "article" && <div className="skeleton loading-banner" />}
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" />
          ))}
        </div>
      )}
    </div>
  );
}
