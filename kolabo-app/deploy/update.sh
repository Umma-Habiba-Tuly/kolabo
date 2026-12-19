#!/usr/bin/env bash
# Brings the server up to date with GitHub. Usage (as root): bash /opt/kolabo/kolabo-app/deploy/update.sh
# The database stays as it is.
set -euo pipefail
cd /opt/kolabo
git pull --ff-only
cd kolabo-app
npm ci --omit=dev --no-audit --no-fund
install -m 644 deploy/kolabo.service /etc/systemd/system/kolabo.service
systemctl daemon-reload
systemctl restart kolabo
for i in $(seq 1 30); do curl -fsS http://127.0.0.1:3000/healthz >/dev/null 2>&1 && { echo "Updated and running."; exit 0; }; sleep 1; done
echo "Kolabo did not start. See: journalctl -u kolabo -n 50"; exit 1
