#!/bin/sh
# Serve the site; when a GitHub token is configured, also run the
# self-recrawl loop (`bloodbank cron`) so the index stays fresh without
# anyone running the crawler by hand. The loop restarts the cron process
# if it ever exits — its due-check (newest star snapshot) makes restarts
# cheap, so this can't turn into a crawl storm.
set -u

if [ -n "${GITHUB_TOKEN:-}${GH_TOKEN:-}" ]; then
  (
    # One-shot: fetch READMEs for packages missing one or whose origin
    # directory is unrecorded. A no-op within seconds once backfilled.
    /app/bloodbank readmes /data/bloodbank.db || true
    while :; do
      /app/bloodbank cron /data/bloodbank.db "${CRAWL_INTERVAL_HOURS:-6}" || true
      echo "[cron] crawler exited; restarting in 5m" >&2
      sleep 300
    done
  ) &
else
  echo "[cron] GITHUB_TOKEN not set; recrawl loop disabled" >&2
fi

exec /app/bloodbank serve /data/bloodbank.db "${PORT:-3000}" /app/static
