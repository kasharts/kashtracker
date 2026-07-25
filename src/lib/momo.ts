import type { EntryType } from "@/lib/types";

export interface ParsedMomoSms {
  type: EntryType;
  amount: number;
  note: string;
  date: string; // ISO date
}

// Heuristic parser for MTN/Airtel Mobile Money SMS text (Uganda). Not
// perfect — the parsed fields pre-fill the Add Entry form so the user can
// review and correct them before saving, rather than being trusted blindly.
export function parseMomoSms(raw: string): ParsedMomoSms | null {
  const text = raw.replace(/\s+/g, " ").trim();
  if (!text) return null;

  const ugx = "(?:UGX|Ugx|ugx)\\s?([\\d,]+(?:\\.\\d+)?)";

  const receivedMatch = text.match(new RegExp(`received\\s+${ugx}`, "i"));
  const paidMatch = text.match(new RegExp(`paid\\s+${ugx}`, "i"));
  const sentMatch =
    text.match(new RegExp(`sent\\s+${ugx}`, "i")) ||
    text.match(new RegExp(`${ugx}\\s+sent`, "i"));
  const withdrawMatch = text.match(new RegExp(`withdr\\w*\\s+${ugx}`, "i"));
  const purchaseMatch = text.match(
    new RegExp(`(?:bought|purchase\\w*)\\s+${ugx}`, "i")
  );

  let type: EntryType;
  let amountStr: string | undefined;

  if (receivedMatch) {
    type = "income";
    amountStr = receivedMatch[1];
  } else if (paidMatch) {
    type = "expense";
    amountStr = paidMatch[1];
  } else if (sentMatch) {
    type = "expense";
    amountStr = sentMatch[1];
  } else if (withdrawMatch) {
    type = "expense";
    amountStr = withdrawMatch[1];
  } else if (purchaseMatch) {
    type = "expense";
    amountStr = purchaseMatch[1];
  } else {
    const anyAmount = text.match(new RegExp(ugx, "i"));
    if (!anyAmount) return null;
    amountStr = anyAmount[1];
    type = /received|credited|deposit/i.test(text) ? "income" : "expense";
  }

  if (!amountStr) return null;
  const amount = Number(amountStr.replace(/,/g, ""));
  if (!amount || Number.isNaN(amount)) return null;

  const fromMatch = text.match(
    /from\s+([A-Z][A-Za-z .'-]{1,40}?)(?:\s+\d|,|\.|\s+on\s|\s+at\s|$)/
  );
  const toMatch = text.match(
    /to\s+([A-Z][A-Za-z .'-]{1,40}?)(?:\s+\d|,|\.|\s+on\s|\s+at\s|$)/
  );
  const counterparty = (type === "income" ? fromMatch?.[1] : toMatch?.[1])?.trim();

  const dateMatch = text.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})/);
  let date = new Date().toISOString().slice(0, 10);
  if (dateMatch) {
    const [, d, m, yRaw] = dateMatch;
    const y = yRaw.length === 2 ? `20${yRaw}` : yRaw;
    date = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  const note = counterparty
    ? `${type === "income" ? "From" : "To"} ${counterparty}`
    : type === "income"
    ? "Mobile money received"
    : "Mobile money payment";

  return { type, amount, note, date };
}
