/**
 * What this file does:
 * Provides stable JSON response helpers and one place to map application errors to HTTP payloads.
 * What calls it:
 * Every REST route under `src/app/api`.
 * What it calls:
 * `next/server` and typed app errors.
 * One thing a junior engineer would likely get wrong:
 * Returning inconsistent response shapes so client code has to special-case every endpoint.
 */

import { NextResponse } from "next/server";

import { AppError } from "@/lib/errors";

export function ok<T>(data: T, init?: number): NextResponse {
  return NextResponse.json(
    {
      ok: true,
      data,
    },
    {
      status: init ?? 200,
    },
  );
}

export function handleRouteError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    // ⚠️ SENIOR NOTE: Stable error envelopes are part of the API contract; changing them casually breaks every client mutation handler.
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      },
      {
        status: error.status,
      },
    );
  }

  return NextResponse.json(
    {
      ok: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred.",
      },
    },
    {
      status: 500,
    },
  );
}
