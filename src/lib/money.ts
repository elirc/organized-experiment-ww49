/**
 * What this file does:
 * Centralizes money calculations so order and refund logic never duplicate arithmetic.
 * What calls it:
 * Order, coupon, refund services, plus UI presenters that format currency.
 * What it calls:
 * Nothing external.
 * One thing a junior engineer would likely get wrong:
 * Using floating point math for currency and creating rounding bugs that only show up after refunds or discounts.
 */

// ⚠️ SENIOR NOTE: Keeping money in integer cents is the simplest guardrail against refund drift.

export function sumCents(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function clampMoney(value: number, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  return Math.min(Math.max(value, min), max);
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}
