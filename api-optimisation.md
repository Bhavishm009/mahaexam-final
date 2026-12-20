# API optimisation

## Findings

Exam submission previously awaited one answer upsert at a time. A 25-answer submission could therefore wait for 25 database round trips before evaluation began. Ranking also loaded every result for the exam to locate one attempt. These are code-path findings. Production latency and database timings have not been measured.

## Changes

- Submit answers in batches of four concurrent writes.
- Fetch existing result records concurrently and insert subject breakdowns in one bulk operation.
- Rank using counts and update the matching attempt directly.
- Open the mobile results screen immediately after submission. Refresh the list and analytics independently.
- Load jobs and blogs independently so one slow response does not delay the other.
- Return submission phase durations in the Server-Timing response header.

## Measurement

Measure the submit endpoint in a staging environment with representative 25-question exams and concurrent students. Compare p50, p95 and failure rates before and after. The Server-Timing header reports milliseconds for answers, submit, evaluate, rank and total. Record network and database time separately. No production load test has been run.

## Next steps

1. Measure database pool wait and query duration during peak exam windows. Tune concurrency against the observed pool capacity.
2. Inspect query plans for result counts by exam and marks. Consider a composite index on examId and obtainedMarks after measuring write cost.
3. Paginate result and notification lists. Fetch only fields required by each screen.
4. Cache public exam catalogues and editorial content with explicit freshness windows. Keep personal results uncached across users.
5. Consider a durable background queue for nonessential ranking work if synchronous ranking remains slow. Preserve an accurate result state and retry handling.
6. Load-test simultaneous submissions and verify scoring, repeated submissions and interrupted connections against a staging database.
