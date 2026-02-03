#!/bin/sh
set -e

# Simple wait-for-redis script. Usage: wait-for-redis.sh <cmd> <args...>
# It reads REDIS_URL env (e.g. redis://redis:6379) or falls back to redis:6379

REDIS_URL=${REDIS_URL:-redis://redis:6379}

# extract host and port
REDIS_HOST=$(echo "$REDIS_URL" | sed -e 's|.*://||' -e 's|:.*||')
REDIS_PORT=$(echo "$REDIS_URL" | sed -e 's|.*:||' -e 's|/.*||')

echo "Waiting for Redis at ${REDIS_HOST}:${REDIS_PORT}..."
while true; do
  if redis-cli -h "$REDIS_HOST" -p "$REDIS_PORT" ping >/dev/null 2>&1; then
    echo "Redis is ready"
    break
  fi
  printf '.'
  sleep 1
done

exec "$@"
