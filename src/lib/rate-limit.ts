import { reportServerError } from "@/lib/observability";

interface RpcClient {
  rpc(
    functionName: string,
    parameters: Record<string, unknown>
  ): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

export type RateLimitResult = "allowed" | "limited" | "unavailable";

export async function checkRateLimit(
  client: RpcClient,
  bucket: "assistant" | "entry_write"
): Promise<RateLimitResult> {
  const { data, error } = await client.rpc("check_rate_limit", {
    p_bucket: bucket,
  });
  if (error) {
    reportServerError("rate_limit.check", error, { bucket });
    return "unavailable";
  }
  return data === true ? "allowed" : "limited";
}
