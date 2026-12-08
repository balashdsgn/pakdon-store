export default function ArticleLoading() {
  return (
    <div className="ed-loading" aria-label="Загружаем статью" aria-busy="true">
      <div className="ed-loading-chip" />
      <div className="ed-loading-story" />
      <div className="ed-loading-story" />
    </div>
  );
}
