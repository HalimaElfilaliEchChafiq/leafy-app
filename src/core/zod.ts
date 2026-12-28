import { config } from "zod";

// Zod speeds up its checks with code built at run time. The content policy forbids that in the
// browser, so it is switched off before any schema is created.
config({ jitless: true });

export { z } from "zod";
