# 3. EmbeddingGemma with hybrid search

Status: accepted, December 2026

## Context

The guide is small (213 passages) and exists in three languages. Questions contain spelling mistakes, Latin-letter Arabic and product names.

## Decision

Keyword search (PostgreSQL full text and trigram similarity on accent-free text) and vector search run together. Reciprocal rank fusion merges the two lists. The rule set in advance was the highest recall at 5 over 60 questions, 20 per language.

| Search                           | Recall at 5 |
| -------------------------------- | ----------- |
| Keyword only                     | 81.7%       |
| BGE-M3, hybrid                   | 86.7%       |
| Qwen3-Embedding-0.6B, hybrid     | 90.0%       |
| EmbeddingGemma-300M, vector only | 95.0%       |
| **EmbeddingGemma-300M, hybrid**  | **98.3%**   |

A reranker was not added: one question out of 60 is left to win, and it would add a model to the memory of the graphics card.

## Consequences

Keyword search alone keeps the advisor working when no embedding service is configured. EmbeddingGemma is distributed under the Gemma terms, which allow commercial use with conditions; see `docs/MODELS.md`.
