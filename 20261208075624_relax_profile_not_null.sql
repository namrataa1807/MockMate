/*
# Relax profile constraints for signup-time creation

1. Modified Tables
- `profiles`: columns college_name, academic_stream, course, study_year, full_name become
  nullable. Previously they were NOT NULL, but the app creates the profile row at
  registration (before the student fills the onboarding wizard), which failed with a
  not-null violation and left new accounts without a profile. Onboarding still requires
  these fields, so real data is always collected; the empty state on the Profile page
  covers any gaps.

2. Security
- No policy changes. RLS and grants unchanged.
*/

ALTER TABLE profiles ALTER COLUMN full_name DROP NOT NULL;
ALTER TABLE profiles ALTER COLUMN college_name DROP NOT NULL;
ALTER TABLE profiles ALTER COLUMN academic_stream DROP NOT NULL;
ALTER TABLE profiles ALTER COLUMN course DROP NOT NULL;
ALTER TABLE profiles ALTER COLUMN study_year DROP NOT NULL;
