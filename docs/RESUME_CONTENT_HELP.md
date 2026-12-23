# Resume builder: writing help

## What it does
Drafts content from what the candidate types. It runs in the browser; no AI service is connected.

| Part | Behaviour |
|---|---|
| Summary / objective | Three drafts from role, qualification, jobs, dates, skills and (optional) industry. The candidate can pick, edit or replace them. |
| Duties | Suggested per job title and seniority. No line is offered to two jobs. Nothing reaches the resume until ticked. |
| Skills | Suggested from role and qualification; added or removed one at a time. |
| Projects | Shown as examples. Added only with "I have done this, add it". |
| Achievements | Never written. The candidate is asked questions. |
| Experience total | From dates, overlapping months counted once. Missing dates are never guessed; no total is stated if a job cannot be counted. |
| Writing check | Spelling, grammar and formal phrasing, with Apply and Undo. |
| Export | Download is enabled only after the candidate confirms the current content is true. |

Code: `src/lib/resume/builder/{roles,duration,generate,summary,writing}.ts`. Role lists live in `roles.ts`; add a
profession there. Tests: `npm run test:resume-builder`.

## Limits
- Role knowledge is a fixed list. An unrecognised title gets general suggestions.
- Wording help is rule-based English. It does not understand free text the way a language model does.

## Optional AI drafting (off)
`/api/resume/assist` uses `src/lib/ai/provider.ts` when a server-side `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` is set.
Without a key the button is hidden and the request is refused.

- Sent, after a tick box: target role, industry, qualification titles, skills, job titles and duty notes.
  Email addresses and phone numbers are removed. Name, contact fields, location, employers and institutions are not sent.
- Returned lines with new figures or award/achievement claims are dropped, and all lines stay unticked suggestions.
- Limits: 5 requests per address per hour, `AI_DAILY_LIMIT` (default 200) per day, capped reply length. These counters
  are per server instance.

Before turning it on: approve the cost, set a spending limit with the provider, name the provider in the privacy
policy and builder privacy note, and test with a Preview-only key.
