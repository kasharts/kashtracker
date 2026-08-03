interface ReportableError {
  message?: string;
  code?: string;
  status?: number | string;
}

export function reportServerError(
  operation: string,
  error: unknown,
  metadata: Record<string, string | number | boolean | null> = {}
): string {
  const eventId = crypto.randomUUID();
  const details =
    typeof error === "object" && error !== null
      ? (error as ReportableError)
      : {};

  // Keep logs structured and deliberately exclude query payloads, notes,
  // amounts, emails, and other user financial data.
  console.error(
    JSON.stringify({
      level: "error",
      eventId,
      operation,
      message: details.message ?? String(error),
      code: details.code ?? null,
      status: details.status ?? null,
      timestamp: new Date().toISOString(),
      ...metadata,
    })
  );
  return eventId;
}

export function throwDataAccessError(operation: string, error: unknown): never {
  const eventId = reportServerError(operation, error);
  throw new Error(`Financial data could not be loaded. Reference: ${eventId}`);
}
