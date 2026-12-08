import type { ButtonHTMLAttributes } from "react";
export function Button({
  tone = "primary",
  loading = false,
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "primary" | "secondary" | "ghost";
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      {...props}
      className={`btn ${tone} ${className}`}
      aria-busy={loading || undefined}
      disabled={loading || props.disabled}
    >
      {loading ? (
        <>
          <span className="spinner" />
          <span className="sr-only">Загрузка</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
