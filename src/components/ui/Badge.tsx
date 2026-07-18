/**
 * What this file does:
 * Renders status pills used across order, coupon, and refund views.
 * What calls it:
 * Dashboard and detail view components.
 * What it calls:
 * Nothing beyond React JSX.
 * One thing a junior engineer would likely get wrong:
 * Repeating hardcoded status colors in several places until the UI becomes inconsistent.
 */

const palette: Record<string, string> = {
  CONFIRMED: "bg-sky-100 text-sky-900",
  READY_TO_PICK: "bg-amber-100 text-amber-900",
  PACKED: "bg-violet-100 text-violet-900",
  SHIPPED: "bg-blue-100 text-blue-900",
  DELIVERED: "bg-emerald-100 text-emerald-900",
  CANCELED: "bg-rose-100 text-rose-900",
  PARTIALLY_REFUNDED: "bg-orange-100 text-orange-900",
  REFUNDED: "bg-stone-200 text-stone-900",
  REQUESTED: "bg-amber-100 text-amber-900",
  APPROVED: "bg-cyan-100 text-cyan-900",
  EXECUTED: "bg-emerald-100 text-emerald-900",
  REJECTED: "bg-rose-100 text-rose-900",
  true: "bg-emerald-100 text-emerald-900",
  false: "bg-stone-200 text-stone-900",
};

export function Badge({
  value,
  label,
}: {
  value: string | boolean;
  label?: string;
}) {
  const key = String(value);

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold tracking-[0.18em] uppercase ${palette[key] ?? "bg-stone-100 text-stone-900"}`}
    >
      {label ?? key.replaceAll("_", " ")}
    </span>
  );
}
