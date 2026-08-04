import Link from "next/link";
import { AlertTriangle, ArrowRight, TrendingUp } from "lucide-react";
import { formatShortDate, formatUGX } from "@/lib/format";
import type { CashFlowForecast } from "@/lib/forecast";

export function ForecastPreview({ forecast }: { forecast: CashFlowForecast }) {
  return (
    <Link href="/forecast" className="kash-card flex items-center gap-3 rounded-[1.5rem] p-4 transition active:scale-[0.99]">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${forecast.shortfallDate ? "bg-expense text-white" : "bg-gold text-ink"}`}>
        {forecast.shortfallDate ? <AlertTriangle size={17} /> : <TrendingUp size={17} />}
      </div>
      <div className="min-w-0 flex-1"><p className="text-sm font-semibold">30-day forecast · {formatUGX(forecast.endingCash)}</p><p className="truncate text-xs text-muted">{forecast.shortfallDate ? `Possible cash gap by ${formatShortDate(forecast.shortfallDate)}` : `Lowest projected balance ${formatUGX(forecast.lowestCash)}`}</p></div>
      <ArrowRight size={15} className="shrink-0 text-muted" />
    </Link>
  );
}
