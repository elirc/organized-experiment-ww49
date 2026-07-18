# User Story Build Path

This suite gives you ten real feature tickets to build inside Marketplace Desk. The stories progress from small UI edits to full-stack architectural work. They are grounded in the current app: dashboard composition in `src/app/page.tsx` lines 36-76, order forms in `src/components/orders/CreateOrderForm.tsx` lines 19-198, API routes under `src/app/api`, business services under `src/services`, repositories over `src/lib/demo/store.ts` lines 56-64, and tests under `src/tests`.

## Difficulty Progression

- Stories 1-3 are easy UI and display changes touching one or two files.
- Stories 4-5 add UI that reads existing data across a few files.
- Stories 6-7 add new route or state behavior.
- Stories 8-9 add full-stack behavior across frontend, backend, and persistence.
- Story 10 is an expert architecture story involving caching/performance and design choices.

## How To Know A Story Is Done

A story is done when every acceptance criterion is independently verifiable, relevant tests pass, and the implementation follows existing boundaries: UI in components, request parsing in validation files, business rules in services, persistence access in repositories, and data vocabulary in `src/domain/models.ts`.

## How To Use AI Without Getting The Solution Handed To You

Use this prompt:

```text
I'm working on Story X. I'm stuck on Y. Here is what I've tried: Z. Don't give me the solution. Ask me questions that help me figure it out, and point me to the files or line ranges I should re-read.
```

Good help should guide you toward files like `src/services/orderService.ts` lines 93-193 or `src/hooks/useApiMutation.ts` lines 24-71 without writing the implementation for you.

