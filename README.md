# Shelf Story

Keep track of your real bookshelves and lend books to friends and family.

This is a prototype for one private group. The admin invites people, members log their books,
and friends request to borrow them. See the [plan](https://claude.ai/artifact/VbtxvxxsYpncTPPoE4JfiC) for scope.

## How it fits together

```
apps/web       React + Vite + React Router. Talks GraphQL to the gateway.
apps/gateway   NestJS. Owns the GraphQL schema, checks JWTs, forwards to services over TCP.
apps/auth      NestJS microservice. Users, groups, invites, passwords, tokens. Owns the `auth` Postgres schema.
libs/contracts Message patterns and payload types shared by the gateway and services.
```

Each service owns its own Postgres schema in one database and talks to nothing else's tables.
The gateway writes the generated GraphQL schema to `apps/gateway/schema.graphql` so you can read it in the repo.

## Run it locally

You need Node 22+ and Docker.

```bash
npm install
cp .env.example .env            # then set JWT_SECRET to a long random string
npm run db:up                   # Postgres in Docker
npm run seed:admin -- "Family & Friends" you@example.com "Your Name" "a-strong-password"
npm run dev                     # starts Postgres, auth, gateway and web
```

Open http://localhost:5173 and sign in as the admin. Use "Create invite link" to invite someone.
The GraphQL endpoint is http://localhost:3000/graphql.

## Everyday commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Run everything with reload on change |
| `npm test` | Unit tests for every project |
| `npm run typecheck` | Type-check every project |
| `npm run build` | Build every project |
| `npx nx run auth:db-generate` | After editing `apps/auth/src/db/schema.ts`, write a new SQL migration |

Migrations in `apps/auth/drizzle` run automatically when the auth service starts.

## Notes

- Sign-in tokens are JWTs signed by the auth service with `JWT_SECRET` and checked by the gateway with the same secret. They last 7 days and live in the browser's local storage.
- Passwords are hashed with bcrypt (cost 12).
- Invite links work once and expire after 14 days. Only the admin can create them.
