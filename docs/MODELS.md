# Models

Everything runs locally. No model weights are stored in the repository.

| Role                        | Model               | Source and pinned version                                                              | Licence                                          | Size, quantisation | Graphics memory                    |
| --------------------------- | ------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------ | ---------------------------------- |
| Reading and drafting        | Gemma 4 E4B         | Ollama `gemma4:e4b`, digest `dc35e8d9c606`                                             | Apache-2.0                                       | 6.6 GB, Q4_K_M     | 5.6 GB together with the next line |
| Search in three languages   | EmbeddingGemma 300M | Ollama `embeddinggemma:300m`, digest `85462619ee72`                                    | Gemma Terms of Use                               | 0.6 GB, BF16       | included above                     |
| Banner stone, argan kernels | FLUX.2 [klein] 4B   | `flux-2-klein-4b-Q8_0.gguf` with `Qwen3-4B-Q4_K_M.gguf`, run with stable-diffusion.cpp | Apache-2.0                                       | 4.3 GB, Q8         | only while pictures are generated  |
| Ingredient pictures, scenes | Z-Image-Turbo       | `z_image_turbo-Q6_K.gguf` with `Qwen3-4B-Q4_K_M.gguf`, run with stable-diffusion.cpp   | Apache-2.0                                       | Q6_K               | only while pictures are generated  |
| Product pictures            | none                | Blender 5.3.1, Cycles, `scripts/render_products.py`                                    | GPL (the tool); the pictures belong to the brand |                    |                                    |

EmbeddingGemma is the one model without an open-source licence. The Gemma terms allow commercial use and pass on a list of prohibited uses. `EMBEDDING_MODEL` accepts any other Ollama embedding model after `pnpm db reindex`, and an empty `EMBEDDING_BASE_URL` turns vector search off.

Models that were compared and not chosen: Qwen3.5-9B ([record 4](adr/0004-language-model.md)) and, for search, BGE-M3 and Qwen3-Embedding-0.6B ([record 3](adr/0003-retrieval.md)).

## Limits

- The model can misread a message. It can only add a situation, never remove one that the word lists found, and it cannot name a product that is not on sale.
- The advisor gives cosmetic advice from the LEAFY guide. It is not a source of medical advice.
- Darija written in Latin letters is recognised for the most common safety words only.
