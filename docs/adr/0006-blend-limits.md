# 6. Cautious limits in the blend builder

Status: accepted, December 2026

## Context

The guide says that essential oils must be diluted and that neem should not be used pure. It gives no percentage. A blend builder without numbers would let a customer fill a bottle with clove oil.

## Decision

Every oil has a maximum share. These are house limits, chosen on the cautious side:

| Oil                               | Maximum share |
| --------------------------------- | ------------- |
| Tea tree, peppermint, rosemary    | 1%            |
| Sage, lemon verbena, clove, thyme | 0.5%          |
| All essential oils together       | 2%            |
| Neem, bitter almond               | 10%           |
| Frankincense                      | 20%           |
| Black seed                        | 25%           |
| Castor, flaxseed, fenugreek       | 50%           |

For comparison, the German Federal Institute for Risk Assessment recommends at most 1% tea tree oil in cosmetics. The builder stops the slider at the limit and says why. The server checks the same rules again when the cart is priced.

The guide describes all oils as cold-pressed, but essential oils are not made that way, and some oils in the range are infusions. Labels and pages therefore say "First cold press", "Infused oil" or "Essential oil".

## Consequences

A cosmetic safety assessor should review these numbers before the store sells real blends.
