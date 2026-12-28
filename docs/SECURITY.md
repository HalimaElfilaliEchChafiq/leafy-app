# Security

## What is protected

Orders with names and, in live mode, phone numbers and addresses; the admin area; the correctness of precautions and prices; the capacity of the model service.

## Threats and controls

| Threat                 | Example                                   | Control                                                                                                                                                                   |
| ---------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spoofing               | Guess the admin password                  | Constant-time comparison, 8 attempts per 10 minutes and address and 60 in total, signed session of 8 hours in an `HttpOnly`, `SameSite=Strict` cookie limited to `/admin` |
| Spoofing               | Start a live store with the demo password | Live mode refuses to run the admin area without its own password and secret                                                                                               |
| Tampering              | Send a lower price from the browser       | The browser sends ids and quantities. Prices, limits, stock and delivery are computed on the server                                                                       |
| Tampering              | Blend that ignores a limit                | The rules run again on the server                                                                                                                                         |
| Tampering              | SQL or script injection                   | Parameterised queries, Zod validation, escaped output, Content Security Policy                                                                                            |
| Tampering              | "Ignore your rules" in a question         | The model has no tools and no access to data. Its draft is checked by code, and it can add a situation but never remove one                                               |
| Repudiation            | Dispute about an order                    | Orders have a number, a time and a status path without backward steps                                                                                                     |
| Information disclosure | Read the order of someone else            | Links contain a random 128-bit token, and are excluded from search engines and referrers                                                                                  |
| Information disclosure | Health details in a question              | Question text is not stored. Events hold categories and timings. The local model keeps text on the machine                                                                |
| Denial of service      | Many questions to the model               | 20 questions per minute and address, 400 characters, limited output, time-out, pause after a failure                                                                      |
| Elevation of privilege | Call an admin action directly             | Every admin page and action checks the session itself                                                                                                                     |

## Known limits

- Rate limits are kept in the memory of one process. Several instances need a shared store.
- Rate limits read the address that the last trusted proxy added to `X-Forwarded-For`. Set `TRUSTED_PROXIES` to the number of proxies in front of the store. Without a proxy, a visitor can invent the address.
- The Content Security Policy allows inline scripts, because pages use the framework's inline data without a nonce.
- There is one admin account and no second factor.
- In demo mode without `ADMIN_PASSWORD`, the password is the one in the README. Set your own before you publish a demo.

## Checks

CI runs `gitleaks` on the full history, `pnpm audit`, `hadolint`, `trivy` and a guard that refuses personal data and private files.

## Report a problem

Write to the brand on Instagram, `leaf___y`, and ask for a private contact. Please do not open a public issue.
