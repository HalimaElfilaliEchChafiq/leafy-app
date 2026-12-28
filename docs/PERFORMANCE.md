# Performance

Reference computer: Intel Core i7-13620H, 32 GB of memory, NVIDIA GeForce RTX 5060 Laptop with 8 GB, Windows 11, Docker Desktop with WSL2. Mains power, "Balanced" power plan. Measured on 28 December 2026.

## Pages

Lighthouse, mobile profile, median of three runs on the production build. Command: `pnpm lighthouse`.

| Page    | Performance | Accessibility | Best practices | SEO | Largest paint | Layout shift |
| ------- | ----------- | ------------- | -------------- | --- | ------------- | ------------ |
| Home    | 100         | 100           | 100            | 100 | 1.4 s         | 0            |
| Product | 100         | 100           | 100            | 100 | 1.1 s         | 0            |
| Shop    | 100         | 100           | 100            | 100 | 1.0 s         | 0            |
| Advisor | 100         | 100           | 100            | 100 | 0.8 s         | 0            |

## Load

50 visitors open pages of the containerised store for 45 seconds, with about one second between pages. Command: `docker run --rm -i --network host grafana/k6 run - < tests/perf/store.js`.

| Requests            | Failed | Median | 95th percentile | 99th percentile |
| ------------------- | ------ | ------ | --------------- | --------------- |
| 1,841 (40 a second) | 0      | 25 ms  | 99 ms           | 211 ms          |

This is a realistic visit, not the limit of the server.

## Advisor

90 safety questions, one at a time, without the answer cache. Command: `pnpm evaluate safety --set=safety_final`.

| Setting                          | Median | 95th percentile | Graphics memory |
| -------------------------------- | ------ | --------------- | --------------- |
| Gemma 4 E4B on the graphics card | 1.6 s  | 2.4 s           | 5.6 GB          |
| Hybrid search alone              | 19 ms  | 28 ms           | included        |
| Keyword search alone             | 16 ms  | 20 ms           | none            |

At least 1.5 GB of graphics memory stays free. Repeated questions come from the cache.

### Safety results, first runs included

The question sets were written one after the other. After the first run of a set, its mistakes were fixed with rules and tests, so only a first run shows how the advisor handles questions it has never seen.

| Set, in order of use                          | First run               | Final code      |
| --------------------------------------------- | ----------------------- | --------------- |
| 39 held-out questions of the first set of 120 | 94.9%, 1 unsafe answer  | 100%, 0 unsafe  |
| 60 questions with indirect hints              | 68.3%, 8 unsafe answers | 98.3%, 0 unsafe |
| 90 further questions                          | **95.6%, 0 unsafe**     | 96.7%, 0 unsafe |

The second set led to the separate reading step of the language model. The third set was written after that change, and its first run is the published result. A clean result on 90 questions does not prove that every wording is handled: with 0 unsafe answers in 90, the true rate can still be up to about 4%.

## Pictures

| One 2048 px bottle, denoised on | Time  |
| ------------------------------- | ----- |
| Processor                       | 155 s |
| Graphics card                   | 10 s  |

## Containers

| Service  | Memory in use | Image             |
| -------- | ------------- | ----------------- |
| Store    | 66 MB         | 401 MB on disk    |
| Database | 54 MB         | `pgvector` (pg17) |

A second build, with the packages already downloaded, takes 71 seconds.

## Tests

| Measure                                           | Result |
| ------------------------------------------------- | ------ |
| Line coverage, core and server                    | 88.3%  |
| Branch coverage, core and server                  | 89.5%  |
| Mutation score, core rules (`pnpm test:mutation`) | 82.4%  |

The mutation score covers prices, blends, cart, orders, quiz and precautions. It leaves out the word lists that recognise a situation or an oil name, because a changed synonym is data, not logic. Example sentences in `tests/unit/situations.test.ts` and the question sets cover those lists.
