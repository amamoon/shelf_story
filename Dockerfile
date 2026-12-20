# One image holds every Node service and the built web app.
# docker-compose.prod.yml starts each service from it with a different command.

# Keep the Node major version in step with .nvmrc.
FROM node:26-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/auth/package.json apps/auth/
COPY apps/books/package.json apps/books/
COPY apps/loans/package.json apps/loans/
COPY apps/gateway/package.json apps/gateway/
COPY apps/web/package.json apps/web/
COPY apps/e2e/package.json apps/e2e/
COPY libs/contracts/package.json libs/contracts/
RUN npm ci
COPY . .
RUN npx nx run-many -t build --projects=contracts,auth,books,loans,gateway,web \
  && npm prune --omit=dev

FROM node:26-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/libs/contracts/package.json libs/contracts/
COPY --from=build /app/libs/contracts/dist libs/contracts/dist
COPY --from=build /app/apps/auth/package.json apps/auth/
COPY --from=build /app/apps/auth/dist apps/auth/dist
COPY --from=build /app/apps/auth/drizzle apps/auth/drizzle
COPY --from=build /app/apps/books/package.json apps/books/
COPY --from=build /app/apps/books/dist apps/books/dist
COPY --from=build /app/apps/books/drizzle apps/books/drizzle
COPY --from=build /app/apps/loans/package.json apps/loans/
COPY --from=build /app/apps/loans/dist apps/loans/dist
COPY --from=build /app/apps/loans/drizzle apps/loans/drizzle
COPY --from=build /app/apps/gateway/package.json apps/gateway/
COPY --from=build /app/apps/gateway/dist apps/gateway/dist
COPY --from=build /app/apps/web/dist web
COPY deploy deploy
USER node
CMD ["node", "apps/gateway/dist/main.js"]
