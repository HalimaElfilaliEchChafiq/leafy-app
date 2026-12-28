# 3. EmbeddingGemma with hybrid search

Status: accepted, December 2026

## Context

The guide is small (213 passages) and exists in three languages. Questions contain spelling mistakes, Latin-letter Arabic and product names.

## Decision

Keyword search (PostgreSQL full text and trigram similarity on accent-free text) and vector search run together. Reciprocal rank fusion merges the two lists. The rule set in advance was the highest recall at 5 over 60 questions, 20 per language.

| Search                           | Recall at 5 | First result correct |
| -------------------------------- | ----------- | -------------------- |
| Keyword only                     | 75.0%       | 60.0%                |
| BGE-M3, hybrid                   | 90.0%       |                      |
| Qwen3-Embedding-0.6B, hybrid     | 93.3%       |                      |
| EmbeddingGemma-300M, vector only | 95.0%       | 76.7%                |
| **EmbeddingGemma-300M, hybrid**  | **95.0%**   | 73.3%                |

EmbeddingGemma wins, by a margin of one question over Qwen3-Embedding: with 60 questions the two cannot be told apart with confidence, and EmbeddingGemma is also the smaller model. For EmbeddingGemma alone, adding keywords changes neither the recall nor the order in a measurable way. Hybrid search was kept because the keyword half still finds a product by its exact name when the embedding service is slow or missing.

A reranker was not added: three questions out of 60 are left to win, and it would add a model to the memory of the graphics card.

## Consequences

Keyword search alone keeps the advisor working when no embedding service is configured. EmbeddingGemma is distributed under the Gemma terms, which allow commercial use with conditions; see `docs/MODELS.md`.
