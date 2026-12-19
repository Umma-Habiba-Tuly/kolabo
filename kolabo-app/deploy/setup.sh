#!/usr/bin/env bash
# One-time setup of Kolabo on a fresh Ubuntu 22.04/24.04 (or Debian 12) server.
# Usage (as root):  bash /opt/kolabo/kolabo-app/deploy/setup.sh your-name.example.com [your-email]
# Safe to run again: it never overwrites the settings file or the database.
set -euo pipefail

HOST_NAME="${1:-}"
ADMIN_EMAIL="${2:-}"
APP=/opt/kolabo/kolabo-app
ENV_FILE=/etc/kolabo.env
CADDYFILE=/etc/caddy/Caddyfile

[ "$(id -u)" = 0 ] || { echo "Run this as root (put sudo in front)."; exit 1; }
[[ "$HOST_NAME" =~ ^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]] || { echo "Give the address people will use, for example: bash setup.sh kolabo.example.com"; exit 1; }
[ -f "$APP/server/app.js" ] || { echo "Clone the repository to /opt/kolabo first."; exit 1; }

# Do not take over a server that is already serving something else.
if ! command -v caddy >/dev/null && ss -ltn | grep -qE ':(80|443)\s'; then
  echo "Something else already uses port 80 or 443 on this server. Stop here and ask for help."; exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -yq curl ca-certificates git openssl ufw debian-keyring debian-archive-keyring apt-transport-https gnupg

if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(`.`)[0]')" -lt 24 ]; then
  curl -fsSL https://deb.nodesource.com/setup_26.x | bash -
  apt-get install -yq nodejs
fi
if ! command -v caddy >/dev/null; then
  curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -q
  apt-get install -yq caddy
fi

id kolabo >/dev/null 2>&1 || useradd --system --home /var/lib/kolabo --shell /usr/sbin/nologin kolabo
install -d -o kolabo -g kolabo -m 700 /var/lib/kolabo
(cd "$APP" && npm ci --omit=dev --no-audit --no-fund)

if [ ! -f "$ENV_FILE" ]; then
  umask 027
  cat > "$ENV_FILE" <<SETTINGS
SITE_URL=https://$HOST_NAME
PORT=3000
HOST=127.0.0.1
DATA_DIR=/var/lib/kolabo
TZ=Asia/Dhaka
TRUST_PROXY=1
DEMO_PASSWORD=kolabo-$(openssl rand -hex 4)
ADMIN_EMAIL=$ADMIN_EMAIL
ADMIN_PASSWORD=$(openssl rand -hex 12)
SMTP_URL=
MAIL_FROM="Kolabo <no-reply@$HOST_NAME>"
SETTINGS
  chown root:kolabo "$ENV_FILE"; chmod 640 "$ENV_FILE"
  umask 022
fi

install -m 644 "$APP/deploy/kolabo.service" /etc/systemd/system/kolabo.service
systemctl daemon-reload
systemctl enable kolabo
systemctl restart kolabo

if ! grep -q "# kolabo" "$CADDYFILE" 2>/dev/null; then
  [ -f "$CADDYFILE" ] && cp "$CADDYFILE" "$CADDYFILE.before-kolabo"
  if grep -qE '^\s*root \* /usr/share/caddy' "$CADDYFILE" 2>/dev/null; then : > "$CADDYFILE"; fi   # the untouched welcome page
  printf '\n# kolabo\n%s {\n\treverse_proxy 127.0.0.1:3000\n}\n' "$HOST_NAME" >> "$CADDYFILE"
fi
caddy validate --config "$CADDYFILE" --adapter caddyfile >/dev/null
systemctl reload caddy

# Firewall: allow the SSH port in use first, so you cannot lock yourself out.
SSH_PORT="$(sshd -T 2>/dev/null | awk '/^port /{print $2; exit}')"
ufw allow "${SSH_PORT:-22}/tcp" >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw --force enable >/dev/null

for i in $(seq 1 30); do curl -fsS http://127.0.0.1:3000/healthz >/dev/null 2>&1 && break; sleep 1; done
curl -fsS http://127.0.0.1:3000/healthz >/dev/null || { echo "Kolabo did not start. See: journalctl -u kolabo -n 50"; exit 1; }

echo
echo "Kolabo is running:   https://$HOST_NAME"
echo "Staff sign-in:       https://$HOST_NAME/admin"
echo "Your passwords:      sudo cat $ENV_FILE"
