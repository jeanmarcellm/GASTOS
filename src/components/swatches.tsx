/** Seletor de cor em paleta (radios nativos, funciona sem JS). */
export function Swatches({
  name,
  options,
  defaultValue,
  size = 34,
  className = "",
}: {
  name: string;
  options: { value: string; label: string; color: string }[];
  defaultValue: string;
  size?: number;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`} role="radiogroup">
      {options.map((o) => (
        <label
          key={o.value}
          title={o.label}
          className="relative cursor-pointer rounded-full ring-ink ring-offset-2 ring-offset-card has-[:checked]:ring-2 has-[:focus-visible]:ring-2"
          style={{ width: size, height: size, background: o.color }}
        >
          <input type="radio" name={name} value={o.value} defaultChecked={o.value === defaultValue} className="sr-only" aria-label={o.label} />
        </label>
      ))}
    </div>
  );
}
