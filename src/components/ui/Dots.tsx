interface DotsProps {
  count: number;
  disabled?: boolean;
  active: number;
  onSelect?: (index: number) => void;
  label?: string;
  className?: string;
}
export function Dots({
  count,
  disabled = false,
  active,
  onSelect,
  label = "Фото",
  className = "",
}: DotsProps) {
  if (count < 2) return null;
  return (
    <div
      className={"slide-dots " + className}
      role={onSelect ? "group" : undefined}
      aria-label={onSelect ? label : undefined}
      aria-hidden={!onSelect || undefined}
    >
      {Array.from({ length: count }, (_, index) =>
        onSelect ? (
          <button
            key={index}
            type="button"
            disabled={disabled}
            aria-label={label + " " + (index + 1)}
            aria-pressed={active === index}
            onClick={() => onSelect(index)}
          >
            <i />
          </button>
        ) : (
          <i key={index} data-active={active === index} />
        ),
      )}
    </div>
  );
}
