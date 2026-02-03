FROM node:22-bullseye AS builder
WORKDIR /app

# Copy package files first to leverage layer cache
COPY package*.json ./
COPY package-lock.json ./

RUN npm ci --prefer-offline --no-audit --no-fund

# Copy source
COPY . ./

# If a prisma schema was provided in the Docker build context (recommended
# when building from the repository root), generate the Prisma client before
# building. The conditional avoids failing builds when the schema isn't
# present in the build context.
ENV NODE_ENV=production
RUN if [ -f prisma/schema.prisma ]; then \
      npx prisma generate && echo "prisma client generated"; \
    else \
      echo "prisma/schema.prisma not found in build context — skipping prisma generate"; \
    fi

# Build Next.js (generates .next/standalone)
RUN npm run build

FROM node:22-bullseye-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copy the standalone build and necessary files from builder
COPY --from=builder /app/.next/standalone/ ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

EXPOSE 3000
CMD ["node", "server.js"]
FROM node:20

WORKDIR /app

RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    libpng-dev \
    libjpeg-dev \
    zlib1g-dev \
    openssl \
  redis-tools \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --include=dev --no-optional && npm cache clean --force

COPY . .
COPY prisma ./prisma

# Copy helper scripts (e.g. wait-for-redis) and make executable
COPY scripts ./scripts
RUN chmod +x ./scripts/*.sh || true

# Prisma Client dentro do container
RUN npx prisma generate

ENV NODE_ENV=production

# Não roda npm run build aqui
# O comando real virá do docker-compose (entry do worker)
