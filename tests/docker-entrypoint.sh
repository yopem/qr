#!/bin/bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT

export PATH="$tmp:$PATH" COMMAND_LOG="$tmp/commands"
export APP_ENV=production APP_KEY=test-key

printf '%s\n' '#!/bin/bash' 'printf "%s\n" "qr $*" >> "$COMMAND_LOG"' > "$tmp/qr"
printf '%s\n' '#!/bin/bash' 'exec sleep 60' > "$tmp/node"
chmod +x "$tmp/qr" "$tmp/node"

status=0
bash "$root/docker-entrypoint.sh" serve --port 8000 || status=$?
[[ $status == 1 ]]
[[ $(<"$COMMAND_LOG") == 'qr serve --port 8000' ]]

bash "$root/docker-entrypoint.sh" migrate --force
[[ $(<"$COMMAND_LOG") == $'qr serve --port 8000\nqr migrate --force' ]]

if APP_KEY= bash "$root/docker-entrypoint.sh" serve >"$tmp/output" 2>&1; then
    printf '%s\n' 'serve must reject a missing APP_KEY' >&2
    exit 1
fi
[[ $(<"$tmp/output") == 'Set APP_KEY before starting Yopem QR.' ]]
