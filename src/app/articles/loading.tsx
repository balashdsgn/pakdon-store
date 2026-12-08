export default function ArticlesLoading() {
  return (
    <div className="ed-loading" aria-label="Загружаем статьи" aria-busy="true">
      <div className="ed-loading-chip" />
      <div className="ed-grid">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="ed-loading-card" />
        ))}
      </div>
    </div>
  );
}
