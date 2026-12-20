# Shelf Story

Keep track of your real bookshelves and lend books to friends and family.

This is a prototype for one private group. The admin invites people, members log their books,
and friends request to borrow them. See the [plan](https://claude.ai/artifact/VbtxvxxsYpncTPPoE4JfiC) for scope.

## How it fits together

```
apps/web       React + Vite + React Router. Talks GraphQL to the gateway.
apps/gateway   NestJS. Owns the GraphQL schema, checks JWTs, forwards to services over TCP.
apps/auth      NestJS microservice. Users, groups, invites, passwords, tokens. Owns the `auth` Postgres schema.
apps/books     NestJS microservice. Books on each member's shelf and ISBN lookup. Owns the `books` Postgres schema.
apps/loans     NestJS microservice. Borrow requests and their status. Owns the `loans` Postgres schema.
apps/e2e       End-to-end tests: starts the real services on a throwaway database and drives them through GraphQL.
libs/contracts Message patterns and payload types shared by the gateway and services.
```

Each service owns its own Postgres schema in one database and talks to nothing else's tables.
The gateway writes the generated GraphQL schema to `apps/gateway/schema.graphql` so you can read it in the repo.

## Run it locally

You need Node 22 (`nvm use` picks it up from `.nvmrc`) and Docker.

```bash
npm install
cp .env.example .env            # then set JWT_SECRET to a long random string
npm run db:up                   # Postgres in Docker
npm run seed:admin -- "Family & Friends" you@example.com "Your Name" "a-strong-password"
npm run dev                     # starts Postgres, auth, books, loans, gateway and web
```

Open http://localhost:5173 and sign in as the admin. Use "Create invite link" to invite someone.
The GraphQL endpoint is http://localhost:3000/graphql.

## Everyday commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Run everything with reload on change |
| `npm test` | Unit tests for every project |
| `npm run e2e` | End-to-end borrow-flow tests (needs Postgres running; uses a separate `shelf_story_e2e` database) |
| `npm run typecheck` | Type-check every project |
| `npm run build` | Build every project |
| `npx nx run <service>:db-generate` | After editing a service's `src/db/schema.ts`, write a new SQL migration |

Each service's migrations (`apps/<service>/drizzle`) run automatically when it starts.

## Deploying

See [deploy/README.md](deploy/README.md): one EC2 server in Sydney, set up with Terraform in `infra/`, deployed by GitHub Actions on every merge to `main`.

## Notes

- Sign-in tokens are JWTs signed by the auth service with `JWT_SECRET` and checked by the gateway with the same secret. They last 7 days and live in the browser's local storage.
- Passwords are hashed with bcrypt (cost 12).
- ISBN lookup uses the free [Open Library Books API](https://openlibrary.org/dev/docs/api/books). If it is down or has no match, the form falls back to typing the details in.
- A loan goes requested → approved → handed over → returned, or ends as declined (owner) or cancelled (borrower). A copy can only be approved for one person at a time; a database index enforces it. A loan is overdue once it has been handed over and its due date has passed in `APP_TIME_ZONE`.
- Invite links work once and expire after 14 days. Only the admin can create them.
