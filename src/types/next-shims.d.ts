declare module "next" {
  export interface Metadata {
    title?: string;
    description?: string;
  }

  export interface NextConfig {
    [key: string]: unknown;
  }
}

declare module "next/navigation" {
  export function redirect(path: string): never;
  export function useRouter(): {
    push(path: string): void;
    refresh(): void;
  };
}

declare module "next/headers" {
  export function cookies(): Promise<{
    get(name: string): { value: string } | undefined;
    set(
      name: string,
      value: string,
      options?: {
        httpOnly?: boolean;
        sameSite?: "lax" | "strict" | "none";
        secure?: boolean;
        path?: string;
        maxAge?: number;
      },
    ): void;
    delete(name: string): void;
  }>;
}

declare module "next/server" {
  export class NextResponse extends Response {
    static json(body: unknown, init?: ResponseInit): NextResponse;
  }
}

declare module "next/link" {
  import type { ComponentPropsWithoutRef, ReactNode } from "react";

  export default function Link(
    props: ComponentPropsWithoutRef<"a"> & {
      href: string;
      children: ReactNode;
    },
  ): JSX.Element;
}

declare module "next/font/google" {
  export function Space_Grotesk(config: { variable: string; subsets: string[] }): { variable: string };
  export function Instrument_Serif(config: {
    variable: string;
    subsets: string[];
    weight: string;
  }): { variable: string };
}
