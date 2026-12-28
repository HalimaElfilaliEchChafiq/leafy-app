import { ZodError } from "zod";

const PAUSE_MS = 30_000;
const openUntil = new Map<string, number>();

export class ServicePaused extends Error {
  constructor(service: string) {
    super(`${service} did not answer a moment ago`);
  }
}

/**
 * After a failure, the service is left alone for a while. Customers then get the
 * quoted guide at once, and do not wait for the same time-out one after the other.
 */
export async function guarded<T>(
  service: string,
  call: () => Promise<T>,
  now = Date.now,
): Promise<T> {
  if ((openUntil.get(service) ?? 0) > now()) throw new ServicePaused(service);
  try {
    const result = await call();
    openUntil.delete(service);
    return result;
  } catch (error) {
    // A reply that cannot be read is not an outage.
    if (!(error instanceof SyntaxError || error instanceof ZodError))
      openUntil.set(service, now() + PAUSE_MS);
    throw error;
  }
}
