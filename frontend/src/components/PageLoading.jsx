import "./page-loading.css";

/** The brand mark, painted in while a page loads. */
export default function PageLoading({ label = "Loading the page…" }) {
  return (
    <div className="page-loading" role="status">
      <div className="page-loading-mark" />
      <p>{label}</p>
    </div>
  );
}
