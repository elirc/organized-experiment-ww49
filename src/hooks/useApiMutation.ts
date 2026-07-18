"use client";

/**
 * What this file does:
 * Wraps JSON mutation requests so client components share one fetch/refresh/error pattern.
 * What calls it:
 * Login, coupon, order, fulfillment, refund, and logout UI components.
 * What it calls:
 * `fetch`, the Next router, and React transition primitives.
 * One thing a junior engineer would likely get wrong:
 * Copy-pasting fetch logic per button and ending up with inconsistent error handling and refresh behavior.
 */

import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";

type RunOptions = {
  url: string;
  method?: "POST" | "DELETE";
  body?: unknown;
  redirectTo?: string;
};

export function useApiMutation() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(options: RunOptions) {
    setPending(true);
    setError(null);

    try {
      const response = await fetch(options.url, {
        method: options.method ?? "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
      });
      const payload = (await response.json()) as {
        ok: boolean;
        error?: {
          message: string;
        };
      };

      if (!response.ok || !payload.ok) {
        throw new Error(payload.error?.message ?? "Request failed.");
      }

      startTransition(() => {
        router.refresh();

        if (options.redirectTo) {
          router.push(options.redirectTo);
        }
      });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Request failed.");
    } finally {
      setPending(false);
    }
  }

  return {
    run,
    pending,
    error,
  };
}
