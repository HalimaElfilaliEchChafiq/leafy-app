# 5. Prices from one formula

Status: accepted, December 2026

## Context

The store needs 69 prices that are consistent with each other and credible for a small brand that sells pressed oils in glass.

## Market check, 28 December 2026

| Product                          | Listing                                      | Price         |
| -------------------------------- | -------------------------------------------- | ------------- |
| Argan oil, 30 ml                 | marjanemall.ma, several brands               | 29 to 60 MAD  |
| Argan oil, 40 ml, Racine Vita    | parachezvous.ma                              | 63 MAD        |
| Organic argan oil, 50 ml, Skinor | parachezvous.ma                              | 87 MAD        |
| Tea tree essential oil, 10 ml    | marjanemall.ma, parachezvous.ma, wlidaty.com | 57 to 105 MAD |

No comparable listing was found that day for prickly pear seed, black seed and castor oil. Their prices follow ranges from the project brief and are less certain.

## Decision

`price = price per ml x volume + packaging, rounded up to the next 5 MAD`. The price per millilitre is set per oil and the packaging per format, in `content/catalog.yaml`. Blends use the same prices per millilitre plus a fee of 15 MAD. Prices sit above mass retail and below luxury pharmacies.

## Consequences

Larger bottles always cost less per millilitre, which a test checks. The founder can change any price in the admin area without the formula. These are sample prices until the store is switched to live mode.
