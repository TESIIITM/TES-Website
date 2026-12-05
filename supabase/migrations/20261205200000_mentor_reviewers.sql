-- Mentors can review too: a reviewer on the mentor team sees junior
-- applicants who applied to mentor (2nd years), or every junior applicant
-- from 3rd year up, by the same rule as the other teams.
--
-- Additive only: one new value for the reviewer_team enum. Nothing else changes;
-- can_review_application() already compares a reviewer's teams with the
-- applicant's roles, and 'mentor' is the role's stored value.

alter type public.reviewer_team add value if not exists 'mentor';
