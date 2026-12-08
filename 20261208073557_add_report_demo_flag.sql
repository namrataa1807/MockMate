/*
# Add demo flag to performance reports

1. Modified Tables
- `performance_reports`: new boolean column `demo` (default false) recording whether the
  evaluation was produced by the demo engine rather than a live AI service. This lets the
  report page show the correct honest labelling even when a report is opened later from
  history, instead of relying on one-time navigation state.

2. Security
- No policy changes; column is covered by existing grants and RLS.
*/

ALTER TABLE performance_reports ADD COLUMN IF NOT EXISTS demo boolean NOT NULL DEFAULT false;
