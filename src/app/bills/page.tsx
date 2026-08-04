import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { BillsManager } from "@/components/BillsManager";
import { MonthFilter } from "@/components/MonthFilter";
import { getBills, getBillPayments, billOccurrences } from "@/lib/data/bills";
import { getCategories } from "@/lib/data/categories";
import { getAllEntries } from "@/lib/data/entries";
import { getSavingsContributions, availableByIncomeCat } from "@/lib/data/savings";
import { getMomoAdvanceTransactions } from "@/lib/data/momo-advance";
import { getWalletTransfers } from "@/lib/data/transfers";
import { getLoanTransactions } from "@/lib/data/loans";
import { normalizeMonth } from "@/lib/date-filter";
import { todayInKampala } from "@/lib/forecast";

function monthEnd(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const day = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return `${month}-${String(day).padStart(2, "0")}`;
}

export default async function BillsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month: requestedMonth } = await searchParams;
  const month = normalizeMonth(requestedMonth);
  const [bills, payments, categories, entries, savings, momo, transfers, loans] = await Promise.all([
    getBills(), getBillPayments(), getCategories(), getAllEntries(),
    getSavingsContributions(), getMomoAdvanceTransactions(), getWalletTransfers(), getLoanTransactions(),
  ]);
  const expenseCategories = categories.filter((category) => category.type === "expense").sort((a, b) => a.sortOrder - b.sortOrder);
  const incomeCategories = categories.filter((category) => category.type === "income").sort((a, b) => a.sortOrder - b.sortOrder);
  return <><main className="flex-1 space-y-5 px-5 pb-28 pt-5"><header className="flex items-center gap-3"><Link href="/" aria-label="Back" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink"><ArrowLeft size={16} /></Link><div><h1 className="text-xl font-semibold tracking-tight">Bills calendar</h1><p className="text-xs text-muted">Plan, pay, and track every due date</p></div></header><MonthFilter month={month} /><BillsManager bills={bills} payments={payments} occurrences={billOccurrences(bills, payments, `${month}-01`, monthEnd(month))} month={month} today={todayInKampala()} expenseCategories={expenseCategories} incomeCategories={incomeCategories} balances={availableByIncomeCat(entries, savings, momo, transfers, loans)} /></main><BottomNav /></>;
}
