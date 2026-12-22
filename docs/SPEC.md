# Rewind product spec

## Status

Scaffolding only. The Rewind-specific product experiences below are planned,
not implemented.

## User

An athlete who tracks workouts in Hevy and wants to reflect on a year of
training progress, remember personal records, and optionally share a concise
recap.

## Core flow

1. Learn what Rewind does and review its privacy information.
2. Connect a Hevy account with the minimum approved read access.
3. Review a year-in-review story and chronological PR timeline.
4. Choose whether to create and share recap cards; sharing is always optional.

## Must-have features

- A cinematic, mobile-friendly year-in-review built from the athlete's workout
  history.
- A chronological timeline of personal records and notable training milestones.
- Shareable recap cards generated only from data the athlete chooses to include.
- Clear empty, loading, and error states, with a useful experience for a new or
  empty account.
- Privacy-first handling, transparent data use, and a clear disconnect path.

## Hevy scopes needed

The product needs read access to workouts and the history needed to derive
training milestones. The published API spec does not define OAuth scope names;
confirm the exact minimum read scope(s) in current official Hevy documentation
before configuring an app. No write scope is needed for this concept.

## Out of scope

- Writing or editing workouts, routines, or descriptions in Hevy.
- Public profiles, social feeds, or automatic sharing.
- AI-generated coaching or training recommendations.
- Treating fictional demo data as a real account or product result.
- Implementing the planned recap and timeline features in this scaffold.

## Open questions

- Which calendar or rolling 12-month period should define a user's year?
- Which PR types and milestone rules are most useful and accurate?
- Which recap-card layouts and export formats should be supported?
- What exact OAuth scopes and consent requirements does Hevy approve?
- How should the one-app-per-developer Labs rule affect the competition plan?
