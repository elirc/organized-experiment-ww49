/**
 * What this file does:
 * Supplies tiny runtime validation primitives for the zero-install build.
 * What calls it:
 * The `*Schemas.ts` files at the request boundary.
 * What it calls:
 * Typed validation errors.
 * One thing a junior engineer would likely get wrong:
 * Assuming TypeScript types validate runtime input and skipping actual request parsing.
 */

import { ValidationError } from "@/lib/errors";

type Issue = {
  field: string;
  message: string;
};

function fail(message: string, issues: Issue[]): never {
  throw new ValidationError(message, issues);
}

export function expectObject(value: unknown, field = "body"): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    fail("Expected a JSON object.", [{ field, message: "Expected an object." }]);
  }

  // ⚠️ SENIOR NOTE: Runtime parsing is the real boundary. TypeScript annotations alone do not protect an HTTP endpoint.
  return value as Record<string, unknown>;
}

export function expectString(
  value: unknown,
  field: string,
  options?: { minLength?: number; maxLength?: number },
): string {
  if (typeof value !== "string") {
    fail(`Invalid ${field}.`, [{ field, message: "Expected a string." }]);
  }

  const trimmed = value.trim();

  if (options?.minLength && trimmed.length < options.minLength) {
    fail(`Invalid ${field}.`, [{ field, message: `Must be at least ${options.minLength} characters.` }]);
  }

  if (options?.maxLength && trimmed.length > options.maxLength) {
    fail(`Invalid ${field}.`, [{ field, message: `Must be at most ${options.maxLength} characters.` }]);
  }

  return trimmed;
}

export function expectBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") {
    fail(`Invalid ${field}.`, [{ field, message: "Expected a boolean." }]);
  }

  return value;
}

export function expectInteger(
  value: unknown,
  field: string,
  options?: { min?: number; max?: number },
): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    fail(`Invalid ${field}.`, [{ field, message: "Expected an integer." }]);
  }

  if (options?.min !== undefined && value < options.min) {
    fail(`Invalid ${field}.`, [{ field, message: `Must be at least ${options.min}.` }]);
  }

  if (options?.max !== undefined && value > options.max) {
    fail(`Invalid ${field}.`, [{ field, message: `Must be at most ${options.max}.` }]);
  }

  return value;
}

export function expectArray(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) {
    fail(`Invalid ${field}.`, [{ field, message: "Expected an array." }]);
  }

  return value;
}

export function expectEnum<T extends readonly string[]>(
  value: unknown,
  field: string,
  choices: T,
): T[number] {
  if (typeof value !== "string" || !choices.includes(value)) {
    fail(`Invalid ${field}.`, [{ field, message: `Expected one of ${choices.join(", ")}.` }]);
  }

  return value as T[number];
}

export function optionalString(
  value: unknown,
  field: string,
  options?: { maxLength?: number },
): string {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  return expectString(value, field, options);
}
