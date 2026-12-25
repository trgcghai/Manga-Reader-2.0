FROM node:24.24.0-alpine3.24@sha256:0a86784c21bbebb1d901d01fcfb06659da580c0d7e81a712d93e4fa2fb3a89f0 AS node-base
RUN apk upgrade --no-cache
WORKDIR /app
COPY package.json package-lock.json ./

FROM node-base AS dependencies
RUN --mount=type=cache,target=/root/.npm npm ci

FROM dependencies AS development
COPY . .
EXPOSE 3001
CMD ["npm", "run", "start:dev"]

FROM dependencies AS builder
COPY . .
RUN npm run build

FROM node-base AS production-dependencies
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev

FROM alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf AS runtime
RUN apk upgrade --no-cache \
    && apk add --no-cache ca-certificates libstdc++ \
    && addgroup -g 1000 node \
    && adduser -D -u 1000 -G node node
COPY --from=node-base /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
ENV NODE_ENV=production
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
USER node
EXPOSE 3001
CMD ["node", "dist/main"]
