import Link from "next/link";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, CalendarClock, ShieldCheck, Sparkles } from "lucide-react";
import { formatShortDate, formatUGX } from "@/lib/format";
import type { CashFlowForecast, ForecastScenario } from "@/lib/forecast";

const scenarioLabels: Record<ForecastScenario, string> = {
  conservative: "Conservative",
  expected: "Expected",
  optimistic: "Optimistic",
};

function forecastPath(forecast: CashFlowForecast) {
  const values = forecast.points.map((point) => point.balance);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 0);
  const span = Math.max(max - min, 1);
  const x = (index: number) => 8 + (index / Math.max(forecast.points.length - 1, 1)) * 304;
  const y = (value: number) => 126 - ((value - min) / span) * 112;
  const line = forecast.points.map((point, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(point.balance).toFixed(1)}`).join(" ");
  const area = `${line} L312,132 L8,132 Z`;
  return { line, area, zeroY: y(0) };
}

export function ForecastDashboard({ forecast }: { forecast: CashFlowForecast }) {
  const chart = forecastPath(forecast);
  const healthy = !forecast.shortfallDate;
  const upcoming = forecast.events.slice(0, 12);
  return (
    <div className="space-y-5">
      <div className="flex rounded-full bg-white/5 p-1 ring-1 ring-border">
        {([30, 60, 90] as const).map((days) => (
          <Link key={days} href={`/forecast?days=${days}&scenario=${forecast.scenario}`} className={`flex-1 rounded-full py-2 text-center text-xs ${forecast.horizonDays === days ? "bg-white font-semibold text-ink" : "text-muted"}`}>{days} days</Link>
        ))}
      </div>
      <div className="flex rounded-full bg-white/5 p-1 ring-1 ring-border">
        {(Object.keys(scenarioLabels) as ForecastScenario[]).map((scenario) => (
          <Link key={scenario} href={`/forecast?days=${forecast.horizonDays}&scenario=${scenario}`} className={`flex-1 rounded-full py-2 text-center text-[11px] ${forecast.scenario === scenario ? "bg-gold font-semibold text-ink" : "text-muted"}`}>{scenarioLabels[scenario]}</Link>
        ))}
      </div>

      <section className="kash-card overflow-hidden rounded-[1.75rem] p-5">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-[10px] uppercase tracking-wider text-muted">Projected balance</p><p className={`mt-1 text-2xl font-semibold ${forecast.endingCash < 0 ? "text-expense" : "text-foreground"}`}>{formatUGX(forecast.endingCash)}</p></div>
          <div className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${healthy ? "bg-income/15 text-income" : "bg-expense/15 text-expense"}`}>
            {healthy ? <ShieldCheck size={12} /> : <AlertTriangle size={12} />}
            {healthy ? "No cash gap" : `Gap ${formatShortDate(forecast.shortfallDate!)}`}
          </div>
        </div>
        <svg viewBox="0 0 320 140" role="img" aria-label={`${forecast.horizonDays}-day projected balance chart`} className="mt-4 h-40 w-full overflow-visible">
          <defs><linearGradient id="forecast-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d7ff00" stopOpacity="0.3" /><stop offset="100%" stopColor="#d7ff00" stopOpacity="0" /></linearGradient></defs>
          <line x1="8" x2="312" y1={chart.zeroY} y2={chart.zeroY} stroke="currentColor" strokeOpacity="0.18" strokeDasharray="4 4" />
          <path d={chart.area} fill="url(#forecast-fill)" />
          <path d={chart.line} fill="none" stroke={forecast.shortfallDate ? "#ff6b6b" : "#d7ff00"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="flex justify-between text-[10px] text-muted"><span>Today · {formatUGX(forecast.currentCash)}</span><span>{forecast.horizonDays} days</span></div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className="kash-card rounded-2xl p-4"><div className="flex items-center gap-1 text-income"><ArrowDownRight size={13} /><p className="text-[10px] uppercase tracking-wider">Projected in</p></div><p className="mt-1 text-base font-semibold">{formatUGX(forecast.scheduledIncome + forecast.estimatedIncome)}</p></div>
        <div className="kash-card rounded-2xl p-4"><div className="flex items-center gap-1 text-expense"><ArrowUpRight size={13} /><p className="text-[10px] uppercase tracking-wider">Projected out</p></div><p className="mt-1 text-base font-semibold">{formatUGX(forecast.scheduledExpenses + forecast.estimatedExpenses + forecast.loansDue)}</p></div>
        <div className="kash-card rounded-2xl p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Lowest point</p><p className={`mt-1 text-base font-semibold ${forecast.lowestCash < 0 ? "text-expense" : ""}`}>{formatUGX(forecast.lowestCash)}</p><p className="text-[10px] text-muted">{formatShortDate(forecast.lowestDate)}</p></div>
        <div className="kash-card rounded-2xl p-4"><p className="text-[10px] uppercase tracking-wider text-muted">Loans due</p><p className="mt-1 text-base font-semibold">{formatUGX(forecast.loansDue)}</p><p className="text-[10px] capitalize text-muted">{forecast.confidence} confidence</p></div>
      </section>

      <section className="kash-card rounded-[1.5rem] p-5">
        <div className="mb-3 flex items-center gap-2"><Sparkles size={15} className="text-gold" /><h2 className="text-sm font-semibold">How this estimate is built</h2></div>
        <div className="space-y-2 text-xs text-muted">
          <div className="flex justify-between gap-3"><span>Scheduled recurring income</span><span className="font-medium text-foreground">{formatUGX(forecast.scheduledIncome)}</span></div>
          <div className="flex justify-between gap-3"><span>Scheduled recurring expenses</span><span className="font-medium text-foreground">{formatUGX(forecast.scheduledExpenses)}</span></div>
          <div className="flex justify-between gap-3"><span>Estimated everyday income</span><span className="font-medium text-foreground">{formatUGX(forecast.estimatedIncome)}</span></div>
          <div className="flex justify-between gap-3"><span>Estimated everyday expenses</span><span className="font-medium text-foreground">{formatUGX(forecast.estimatedExpenses)}</span></div>
          <p className="border-t border-border pt-2 text-[10px]">Based on {forecast.historyDays || 0} days of available history. Forecasts are planning estimates, not guaranteed balances.</p>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center gap-2"><CalendarClock size={15} className="text-gold" /><h2 className="text-sm font-semibold">Upcoming scheduled items</h2></div>
        <div className="space-y-2">
          {upcoming.length === 0 ? <div className="kash-card rounded-2xl p-5 text-center text-sm text-muted">No recurring items or loan due dates in this period.</div> : upcoming.map((event, index) => (
            <div key={`${event.date}-${event.kind}-${index}`} className="kash-card flex items-center justify-between gap-3 rounded-2xl p-4">
              <div className="min-w-0"><p className="truncate text-sm font-medium">{event.label}</p><p className="text-[10px] capitalize text-muted">{formatShortDate(event.date)} · {event.kind.replaceAll("-", " ")}</p></div>
              <p className={`shrink-0 text-sm font-semibold ${event.kind === "recurring-income" ? "text-income" : "text-expense"}`}>{event.kind === "recurring-income" ? "+" : "−"}{formatUGX(event.amount)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
