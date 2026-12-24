#!/bin/bash
# =============================================================================
# N1MM Rotor Server — HTTPS setup (nginx reverse proxy + Let's Encrypt)
#
# Puts nginx on ports 80/443 in front of the n1mm_rotor_web binary and
# obtains a certificate with certbot. The web binary itself is moved to a
# local HTTP port (default 8080); certbot renews the certificate
# automatically via its systemd timer.
#
# Requirements before running:
#   - A public DNS name that points to this network (e.g. a DDNS hostname)
#   - Router port-forwards: TCP 80 and TCP 443 -> this Pi
#
# Usage:  sudo bash setup_ssl.sh yourdomain.example.com [mail@example.com]
# =============================================================================
set -e

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BOLD='\033[1m'; NC='\033[0m'
ok()   { echo -e "${GREEN}✓${NC} $*"; }
info() { echo -e "${BOLD}--- $* ---${NC}"; }
warn() { echo -e "${YELLOW}! $*${NC}"; }
die()  { echo -e "${RED}ERROR: $*${NC}"; exit 1; }

CFG=/etc/n1mm_rotor_server/n1mm_rotor_server.conf
SITE=/etc/nginx/sites-available/n1mm_rotor
WEB_LOCAL_PORT=8080

echo ""
echo -e "${BOLD}N1MM Rotor Server — HTTPS setup${NC}"
echo "================================"
echo ""

[ "$EUID" -eq 0 ] || die "Please run with sudo:  sudo bash setup_ssl.sh <domain> [email]"
[ -f "$CFG" ]     || die "Config not found at $CFG — install the rotor server first"

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ]; then
    read -r -p "Public domain name (e.g. rotor.example.com): " DOMAIN
fi
[ -n "$DOMAIN" ] || die "A domain name is required"

EMAIL="${2:-}"
if [ -z "$EMAIL" ]; then
    read -r -p "E-mail for Let's Encrypt expiry notices (empty = none): " EMAIL
fi

# ── Step 1: Move the web binary off port 80 ───────────────────────────────────
# (before installing nginx — the nginx package refuses to start when
#  port 80 is already taken, which would abort this script later on)
info "Step 1/5 — Moving the rotor web interface to local port $WEB_LOCAL_PORT"
CUR_PORT=$(grep -E '^web_port=' "$CFG" | tail -n1 | cut -d= -f2)
CUR_PORT=${CUR_PORT:-80}
if [ "$CUR_PORT" = "80" ] || [ "$CUR_PORT" = "443" ]; then
    sed -i "s/^web_port=.*/web_port=$WEB_LOCAL_PORT/" "$CFG"
    systemctl restart n1mm_rotor_web
    ok "web_port changed $CUR_PORT -> $WEB_LOCAL_PORT (n1mm_rotor_web restarted)"
else
    WEB_LOCAL_PORT=$CUR_PORT
    ok "web_port already $CUR_PORT — nginx will proxy to it"
fi
echo ""

# ── Step 2: Install nginx + certbot ───────────────────────────────────────────
info "Step 2/5 — Installing nginx and certbot"
apt-get update
apt-get install -y nginx certbot python3-certbot-nginx
ok "nginx + certbot installed"
echo ""

# ── Step 3: nginx reverse-proxy site ──────────────────────────────────────────
info "Step 3/5 — Writing nginx site config"
cat > "$SITE" << EOF
# N1MM Rotor Server — reverse proxy (HTTPS added by certbot)
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    location / {
        proxy_pass http://127.0.0.1:$WEB_LOCAL_PORT;
        proxy_set_header Host              \$host;
        proxy_set_header X-Real-IP         \$remote_addr;
        proxy_set_header X-Forwarded-For   \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    # Server-Sent Events (live rotor/wind/log stream): no buffering,
    # no timeout — otherwise the dashboard freezes behind the proxy.
    location /api/events {
        proxy_pass http://127.0.0.1:$WEB_LOCAL_PORT;
        proxy_set_header Host              \$host;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 24h;
        chunked_transfer_encoding off;
    }
}
EOF
ln -sf "$SITE" /etc/nginx/sites-enabled/n1mm_rotor
rm -f /etc/nginx/sites-enabled/default
nginx -t
if systemctl is-active --quiet nginx; then
    systemctl reload nginx
else
    systemctl enable --now nginx
fi
ok "nginx proxies $DOMAIN -> 127.0.0.1:$WEB_LOCAL_PORT"
echo ""

# ── Step 4: Certificate via Let's Encrypt ─────────────────────────────────────
info "Step 4/5 — Requesting certificate for $DOMAIN"
warn "This needs port 80 AND 443 forwarded to this Pi, and $DOMAIN must"
warn "resolve to your public IP — otherwise the challenge will fail."
if [ -n "$EMAIL" ]; then
    certbot --nginx -d "$DOMAIN" --redirect --agree-tos --no-eff-email -m "$EMAIL"
else
    certbot --nginx -d "$DOMAIN" --redirect --agree-tos --register-unsafely-without-email
fi
ok "Certificate installed — HTTP now redirects to HTTPS"
echo ""

# ── Step 5: Renewal check ─────────────────────────────────────────────────────
info "Step 5/5 — Verifying automatic renewal"
certbot renew --dry-run
ok "Automatic renewal works (systemd timer: certbot.timer)"
echo ""

echo "================================"
echo -e "${GREEN}${BOLD} HTTPS setup complete!${NC}"
echo "================================"
echo ""
echo -e " Dashboard:  ${BOLD}https://$DOMAIN/${NC}"
echo ""
echo " Finish up:"
echo "   1. In the dashboard: Settings -> SMTP -> Server URL = https://$DOMAIN"
echo "      (so e-mail links point to the HTTPS address)"
echo "   2. LAN access without proxy stays available on port $WEB_LOCAL_PORT:"
echo "      http://<pi-ip>:$WEB_LOCAL_PORT/"
echo ""
