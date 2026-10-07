This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Marketplace Desk (what this repo actually is)
A learning build of a marketplace order desk: orders, coupons, fulfillment, cancellation, and a three-step refund flow (request, approve, execute). It runs on Next.js 16.2.4 and React 19.2.4 (`package.json`). There is no database, ORM, or schema library. All data lives in an in-memory store that is seeded on first use and lost on restart (`src/lib/demo/store.ts:66-280`).

### Run it
| Task | Command | Needs `npm install`? |
| --- | --- | --- |
| Dev server | `npm run dev`, then open `http://localhost:3000` | yes |
| Lint | `npm run lint` | yes |
| Type check | `npm run typecheck` (runs `node_modules/typescript/bin/tsc`) | yes |
| Tests | `npm test` | **no**, by reading: the script needs only Node 22 (`--experimental-strip-types`) and `scripts/alias-loader.mjs`, and the four test files import only `node:` modules and files under `src/` that never import `next` or `react` |

No environment variables, migrations, or seed commands are needed.

### Demo accounts
From `src/lib/demo/store.ts:67-110`. The login page offers the first five as shortcuts (`src/components/auth/LoginForm.tsx:18-24`).

| Email | Password | Role |
| --- | --- | --- |
| `ada@market.dev` | `demo-admin` | ADMIN |
| `owen@market.dev` | `demo-ops` | OPERATIONS |
| `farah@market.dev` | `demo-finance` | FINANCE |
| `willa@market.dev` | `demo-warehouse` | WAREHOUSE |
| `alex@example.com` | `demo-customer` | CUSTOMER (owns ORD-1001) |
| `blair@example.com` | `demo-customer` | CUSTOMER (owns ORD-1002; not on the login shortcuts) |

There is no SUPPORT account, although the role exists (`src/lib/auth/permissions.ts:31`).

### Where the code is
- HTTP routes: `src/app/api/**/route.ts` (12 handlers in 9 files).
- Business rules: `src/services/*.ts`. Permissions: `src/lib/auth/permissions.ts` and `src/lib/auth/authorize.ts`.
- Data access: `src/repositories/*.ts` over `src/lib/demo/store.ts`.
- Tests: `src/tests/*.test.ts`.

### Where the docs are
- `docs/architecture/` - layers, permissions, domain model, request traces, and the [verified findings list](docs/architecture/README.md#verified-findings).
- `docs/learning/` - reading path, flow traces, load-bearing files, test rationale.
- `docs2/` - three longer study tracks (architecture map, missions, user stories).

### Known gaps (details in the findings list)
Invalid JSON bodies return 500; `GET /api/coupons` needs no login; PACKED orders can be canceled despite the state table; canceling keeps the coupon use; product-limited coupons discount the whole cart; one ADMIN can request, approve, and execute the same refund.

---

The rest of this file is the original `create-next-app` text. **Correction:** two of its statements do not match this repo. The page lives at `src/app/page.tsx`, not `app/page.tsx`, and `src/app/layout.tsx:2-14` loads Space Grotesk and Instrument Serif, not Geist.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
