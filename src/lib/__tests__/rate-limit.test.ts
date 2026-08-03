import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit } from "@/lib/rate-limit";

describe("checkRateLimit", () => {
  const rpc = vi.fn();
  const client = { rpc };

  beforeEach(() => vi.clearAllMocks());

  it("allows requests accepted by the shared database limiter", async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    await expect(checkRateLimit(client, "assistant")).resolves.toBe("allowed");
    expect(rpc).toHaveBeenCalledWith("check_rate_limit", {
      p_bucket: "assistant",
    });
  });

  it("blocks requests over the limit", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    await expect(checkRateLimit(client, "entry_write")).resolves.toBe(
      "limited"
    );
  });

  it("fails closed when the limiter is unavailable", async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { message: "database unavailable" },
    });
    await expect(checkRateLimit(client, "assistant")).resolves.toBe(
      "unavailable"
    );
  });
});
