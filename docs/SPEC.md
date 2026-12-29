# Training Atlas product spec

## Goal

Help someone who logs in Hevy notice something about their training that was hard to see before. It explores the whole history and is not a year-in-review.

## User

A lifter with months or years of Hevy workouts who wants to know why progress moved or stopped.

## Core flow

1. Open the app on a sample athlete, or connect Hevy.
2. Drag the line through time. The body, the numbers and every chart follow.
3. Narrow to a block, muscle or exercise.
4. Open a plateau and compare it with the weeks before it broke.

## Rules

The constants live in `src/lib/atlas` and the "How it works" page reads most of them from there.

- Muscle sets: 1 for the main muscle, 0.5 for each assisting muscle, no warmups, averaged over 28 days.
- Identity: 1 to 5, 6 to 12 and 13 or more reps. A range needs half of the sets.
- Estimated max: Epley, weighted sets of 1 to 12 reps, best of the last 28 days.
- Plateau: 56 days and 8 sessions without beating the high by 0.5%. More than 21 days away from the lift resets it.
- Blocks: breaks of 14 days or more, plus lasting changes in weekly rep ranges or sets.

## Hevy access

Read from Hevy's developer pages on 2026-12-29.

- Scopes: `read-workout`, `read-exercise`, `read-profile`.
- Access tokens last 1 hour. Each refresh token works once.
- 1,000 requests per 5 minutes per IP address, shared by everyone using our server. Workouts come 10 per page.
- An integration works for 10 Hevy accounts until Hevy approves it.

## Privacy

- No database. Workouts go from Hevy through the server to the browser and are not stored.
- Notes, descriptions, photos and videos are dropped on the server.
- The sign-in is kept in an encrypted cookie for up to 30 days.

## Out of scope

- Writing to Hevy.
- Predictions, coaching and program import.
- Comparing or combining people.
