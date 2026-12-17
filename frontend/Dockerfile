FROM node:24.23.0-alpine3.24 AS node-base

RUN apk add --no-cache \
      busybox=1.37.0-r32 \
      libcrypto3=3.5.10-r0 \
      libssl3=3.5.10-r0 \
    && npm pack --ignore-scripts --silent tar@7.5.24 --pack-destination /tmp \
    && tar -xzf /tmp/tar-7.5.24.tgz --strip-components=1 -C /usr/local/lib/node_modules/npm/node_modules/tar \
    && rm /tmp/tar-7.5.24.tgz

# ---- Development ----
FROM node-base AS development

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3000
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# ---- Production Builder ----
FROM node-base AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
ARG VITE_MEDIA_BASE_URL
ENV VITE_MEDIA_BASE_URL=${VITE_MEDIA_BASE_URL}
ARG VITE_API_URL
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

# ---- Production Runtime ----
FROM node-base AS runtime

WORKDIR /app
ENV NODE_ENV=production
ENV NITRO_HOST=0.0.0.0
ENV NITRO_PORT=3000

# Patch npm's bundled tar after all build-time npm operations are complete.
RUN npm pack --ignore-scripts --silent tar@8.0.2 --pack-destination /tmp \
    && tar -xzf /tmp/tar-8.0.2.tgz --strip-components=1 -C /usr/local/lib/node_modules/npm/node_modules/tar \
    && rm /tmp/tar-8.0.2.tgz

COPY --from=builder /app/.output ./.output

EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
