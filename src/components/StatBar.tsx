import { formatUGX } from "@/lib/format";

export function StatBar({
  label,
  amount,
  max,
  colorClass = "bg-ink",
  color,
}: {
  label: string;
  amount: number;
  max: number;
  /** Tailwind background class, used when `color` isn't given. */
  colorClass?: string;
  /** Hex color for user-defined categories — takes priority via inline style. */
  color?: string;
}) {
  const pct = max > 0 ? Math.max((amount / max) * 100, amount > 0 ? 3 : 0) : 0;

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-muted">{formatUGX(amount)}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-background">
        <div
          className={`h-full rounded-full ${color ? "" : colorClass}`}
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
