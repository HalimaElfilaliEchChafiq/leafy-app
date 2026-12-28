import { expect, it, vi } from "vitest";
import { guarded, ServicePaused } from "@/server/breaker";

it("pauses a failing service, then tries again", async () => {
  let time = 0;
  const now = () => time;
  const call = vi.fn().mockRejectedValueOnce(new Error("down")).mockResolvedValue("up");
  await expect(guarded("s", call, now)).rejects.toThrow("down");
  await expect(guarded("s", call, now)).rejects.toBeInstanceOf(ServicePaused);
  expect(call).toHaveBeenCalledTimes(1);
  time = 30_001;
  await expect(guarded("s", call, now)).resolves.toBe("up");
  await expect(guarded("s", call, now)).resolves.toBe("up");
});
