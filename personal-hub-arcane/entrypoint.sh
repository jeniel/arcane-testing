#!/bin/sh
# Boots the container: migrations -> seed -> application.
# Safe to run on every start and on every restart.
set -e

DATA_DIR="${DATA_DIR:-/data}"
APP_USER="node"

# A named volume created by an older container may still belong to root.
# Repair ownership once, then leave the volume alone.
if [ "$(id -u)" = "0" ]; then
  mkdir -p "$DATA_DIR/public" "$DATA_DIR/private"
  volume_owner="$(stat -c '%u' "$DATA_DIR" 2>/dev/null || echo 0)"
  if [ "$volume_owner" != "$(id -u "$APP_USER")" ]; then
    echo "Fixing ownership of $DATA_DIR ..."
    chown -R "$APP_USER:$APP_USER" "$DATA_DIR"
  fi
fi

echo "Applying database migrations..."
# Applies every migration in prisma/migrations that is not recorded yet.
# It never drops or resets existing data.
./node_modules/.bin/prisma migrate deploy

echo "Ensuring the first administrator and singleton records exist..."
# Idempotent: only writes what is missing.
node dist/seed.js || echo "Seed step reported a problem; continuing startup."

echo "Starting the application..."
if [ "$(id -u)" = "0" ]; then
  # Drop privileges: the Node process runs as `node`, and because su-exec execs
  # it becomes PID 1 and receives SIGTERM directly for a clean shutdown.
  exec su-exec "$APP_USER:$APP_USER" node dist/index.js
fi
exec node dist/index.js