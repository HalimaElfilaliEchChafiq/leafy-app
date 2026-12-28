const DATE = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" });
/** The import writes all texts within a few seconds. */
const IMPORT_MS = 60_000;

/** Texts that still carry the time of the first import were never edited. */
export const editedOn = (at: Date, imported: Date): string | null =>
  at.getTime() - imported.getTime() > IMPORT_MS ? DATE.format(at) : null;
