#!/bin/sh
set -eu
: "${HEALTH_API_ORIGIN:?Set HEALTH_API_ORIGIN to the API origin, including http:// or https://}"
if ! printf '%s\n' "$HEALTH_API_ORIGIN" | grep -Eq '^https?://[A-Za-z0-9.-]+(:[0-9]+)?$'; then
  echo 'HEALTH_API_ORIGIN must be an HTTP(S) origin with no path or trailing slash.' >&2
  exit 1
fi
