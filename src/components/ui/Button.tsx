import type { ButtonHTMLAttributes } from "react";
import { Icon } from "./Icon";
type Native = ButtonHTMLAttributes<HTMLButtonElement>;
export function Button({
  tone = "primary",
  size = "m",
  loading = false,
  className = "",
  children,
  ...props
}: Native & {
  tone?: "primary" | "secondary" | "ghost";
  size?: "s" | "m" | "l";
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      {...props}
      className={`btn pressable ${tone} btn--${size} ${className}`}
      aria-busy={loading || undefined}
      disabled={loading || props.disabled}
    >
      <span className="btn-content">{children}</span>
      {loading && <span className="spinner" aria-label="Загрузка" />}
    </button>
  );
}
export function IconButton({
  icon,
  label,
  tone = "secondary",
  className = "",
  ...props
}: Native & { icon: string; label: string; tone?: "primary" | "secondary" }) {
  return (
    <button
      type="button"
      {...props}
      className={`icon-btn pressable ${tone} ${className}`}
      aria-label={label}
    >
      <Icon name={icon} size={20} />
    </button>
  );
}
