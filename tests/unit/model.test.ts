import { afterEach, expect, it, vi } from "vitest";
import { withWakeUp, type AdvisorModel, type ReadingRequest } from "@/server/advisor/model";
import { ServicePaused } from "@/server/breaker";

const request = {} as ReadingRequest;
const reading = { situations: [], oils: [] };
afterEach(() => vi.useRealTimers());

it("loads a sleeping model once, in the background, and uses it when it is ready", async () => {
  vi.useFakeTimers();
  let loaded: () => void = () => undefined;
  const read = vi.fn().mockRejectedValueOnce(new Error("time-out")).mockResolvedValue(reading);
  const warmUp = vi.fn(() => new Promise<void>((resolve) => (loaded = resolve)));
  const model = withWakeUp({ name: "m", warmUp, read, draft: vi.fn() } as AdvisorModel);

  await expect(model.read(request)).rejects.toThrow("time-out");
  // Longer than the pause after a failure, and still loading: nobody waits for it.
  vi.advanceTimersByTime(60_000);
  await expect(model.read(request)).rejects.toBeInstanceOf(ServicePaused);
  expect(warmUp).toHaveBeenCalledTimes(1);
  expect(read).toHaveBeenCalledTimes(1);

  loaded();
  await vi.advanceTimersByTimeAsync(0);
  await expect(model.read(request)).resolves.toEqual(reading);
});

it("does not reload a model that answered with unreadable text", async () => {
  const warmUp = vi.fn(() => Promise.resolve());
  const read = vi.fn().mockRejectedValue(new SyntaxError("not JSON"));
  const model = withWakeUp({ name: "m", warmUp, read, draft: vi.fn() } as AdvisorModel);
  await expect(model.read(request)).rejects.toThrow("not JSON");
  expect(warmUp).not.toHaveBeenCalled();
});
