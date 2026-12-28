# 2. Safety rules run in code, after the model

Status: accepted, December 2026

## Context

Customers ask about pregnancy, allergies, children and undiluted essential oils. The guide has a precaution for many of these cases. A prompt can ask a model to respect them, but nothing guarantees that it will.

## Options

- Prompt only.
- A second model that judges the first one. Slower, and it can be wrong too.
- Fixed rules that read the question and the precautions, and decide what may be shown.

## Decision

Fixed rules. Each card of the guide is parsed into precautions. The question is matched against 15 situations in English, French, Arabic and Moroccan Arabic, with tolerance for spelling mistakes. When a situation is present:

1. Products with a matching precaution are removed. A precaution written in one language counts in all three.
2. The text comes from fixed sentences, not from the model.
3. The precaution is quoted word for word, with its source.
4. Products without information for that situation are described as such, never as safe.

The model may add a situation that the rules missed. It can never remove one. Without a situation, the model's text is shown only if it names no product outside the catalogue, no number that is absent from its sources, and no medical claim.

## Consequences

The text of a safety answer is less varied. New ways to describe a situation need a new pattern and a test. The evaluation set measures how often that happens on questions the rules were not tuned on.
