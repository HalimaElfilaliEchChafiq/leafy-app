/**
 * Load test of the running store, without a language model:
 *   docker run --rm -i -e BASE=http://host.docker.internal:3400 grafana/k6 run - < tests/perf/store.js
 */
import { check, sleep } from "k6";
import http from "k6/http";

const BASE = __ENV.BASE || "http://localhost:3400";
const PAGES = ["/", "/shop", "/oils/argan", "/blend", "/oils/tea-tree"];

export const options = {
  scenarios: {
    visitors: {
      executor: "ramping-vus",
      stages: [
        { duration: "10s", target: 50 },
        { duration: "30s", target: 50 },
        { duration: "5s", target: 0 },
      ],
    },
  },
  summaryTrendStats: ["p(50)", "p(95)", "p(99)", "max"],
  thresholds: { http_req_failed: ["rate<0.01"], http_req_duration: ["p(95)<500"] },
};

export default function visit() {
  const page = PAGES[Math.floor(Math.random() * PAGES.length)];
  const response = http.get(BASE + page, { tags: { name: page } });
  check(response, { "status is 200": (r) => r.status === 200 });
  sleep(0.5 + Math.random());
}
