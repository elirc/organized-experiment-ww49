# Mission Learning Path

This suite is a training campaign for the Marketplace Desk codebase. You are not reading passively. You are learning to trace code, annotate it, test assumptions, and explain flows under pressure.

The app is a Next.js/TypeScript order-management training system: scripts live in `package.json` lines 6-13, pages and API routes live under `src/app`, domain types live in `src/domain/models.ts` lines 12-190, mutations use `src/hooks/useApiMutation.ts` lines 24-71, business rules live under `src/services`, persistence is the demo store in `src/lib/demo/store.ts` lines 56-64 and 262-280, and focused Node tests live in `src/tests`.

## Recommended Pacing

- Tier 1: one or two missions per sitting. Goal: get comfortable finding code and naming responsibilities.
- Tier 2: one mission per sitting. Goal: trace full flows and review changes critically.
- Tier 3: one mission per sitting. Goal: think like an owner, not only an implementer.

## How To Self-Grade

Each mission includes a Socratic checkpoint and a rubric. Answer first, then compare. A strong answer cites file paths and line ranges, and it can describe both "what happens" and "why this boundary exists."

## How This Differs From Normal Documentation

Normal documentation tells you what is true. This suite makes you practice the engineering moves: find the entry point, follow the data, identify the rule owner, predict failure modes, and explain the tradeoff.

