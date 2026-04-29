# Smart Test Scenario Generator

Describe UI components and behaviours, get back a generated set of test scenarios covering happy paths, edge cases, errors, accessibility, and responsiveness. Output as Given/When/Then, Gherkin features, Playwright skeletons, or a checklist.

## Stack

- Next.js 14 (App Router)
- React + TypeScript
- Tailwind CSS, dark mode, mobile-first
- Neon Postgres via @neondatabase/serverless
- Vercel Analytics + Speed Insights

## Env

`DATABASE_URL` - Neon Postgres connection string.

## Routes

- `GET /api/scenarios` - list saved sets
- `POST /api/scenarios` - generate and save a set
- `DELETE /api/scenarios?id=...` - delete a set

## Local dev

```bash
npm install
DATABASE_URL=... npm run dev
```
