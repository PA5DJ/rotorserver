#!/bin/bash
# =============================================================================
# N1MM Rotor Server — Local VOACAP propagation server (self-hosted, free)
#
# Installs a fully local replacement for the public Open HamClock Backend:
#   - voacapl        : the VOACAP propagation engine (Fortran, open source)
#   - voacap-service : the OHB map service around it (Python, AGPL)
# and points the rotor web interface (prop_server) at it. After this the
# propagation overlay works with zero external dependencies or rate limits.
#
# Usage:  sudo bash setup_prop.sh
# Re-running is safe: existing parts are detected/updated, not rebuilt.
# =============================================================================
set -e

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BOLD='\033[1m'; NC='\033[0m'
ok()   { echo -e "${GREEN}✓${NC} $*"; }
info() { echo -e "${BOLD}--- $* ---${NC}"; }
warn() { echo -e "${YELLOW}! $*${NC}"; }
die()  { echo -e "${RED}ERROR: $*${NC}"; exit 1; }

CFG=/etc/n1mm_rotor_server/n1mm_rotor_server.conf
SVC_DIR=/opt/voacap-service
VOACAPL_SRC=/opt/voacapl-src
ITSHFBC=/usr/local/share/voacapl/itshfbc
UWSGI_INI=/etc/n1mm_rotor_server/voacap-uwsgi.ini
PROP_PORT=8089

echo ""
echo -e "${BOLD}N1MM Rotor Server — local VOACAP propagation server${NC}"
echo "====================================================="
echo ""

[ "$EUID" -eq 0 ] || die "Please run with sudo:  sudo bash setup_prop.sh"
INSTALL_USER="${SUDO_USER:-root}"

# ── Step 1: Dependencies (all plain apt packages, no pip needed) ──────────────
info "Step 1/6 — Installing dependencies"
apt-get update
apt-get install -y gfortran autoconf automake build-essential git curl \
    ca-certificates libgfortran5 python3 python3-cartopy python3-numpy \
    python3-scipy python3-pil python3-matplotlib python3-ephem \
    uwsgi uwsgi-plugin-python3
ok "Dependencies installed"
echo ""

# ── Step 2: Build/install voacapl (the VOACAP engine) ─────────────────────────
info "Step 2/6 — VOACAP engine (voacapl)"
if command -v voacapl >/dev/null 2>&1 && [ -d "$ITSHFBC" ]; then
    ok "voacapl already installed ($(command -v voacapl))"
else
    if [ ! -d "$VOACAPL_SRC" ]; then
        git clone --depth=1 https://github.com/jawatson/voacapl.git "$VOACAPL_SRC"
    fi
    cd "$VOACAPL_SRC"
    automake --add-missing 2>/dev/null || true
    autoreconf 2>/dev/null || autoreconf -i
    ./configure
    make -j"$(nproc)"
    make install
    # itshfbc data: makeitshfbc copies into $HOME — force the system path
    mkdir -p /usr/local/share/voacapl
    HOME=/usr/local/share/voacapl makeitshfbc
    [ -d "$ITSHFBC" ] || die "itshfbc data not found at $ITSHFBC after makeitshfbc"
    cd /
    ok "voacapl built and installed, data at $ITSHFBC"
fi

# OHB calibration: voacapl must report itself as the IONCAP-absorption
# variant, otherwise the service rejects/mis-runs predictions
VERSION_FILE="$ITSHFBC/database/version.w32"
if [ -f "$VERSION_FILE" ]; then
    sed -i 's/Version \([0-9.]*\)W/Version \1I/' "$VERSION_FILE"
    ok "version.w32 patched (IONCAP absorption mode)"
else
    warn "version.w32 not found at $VERSION_FILE — check the itshfbc path"
fi
echo ""

# ── Step 3: The map service (voacap-service) ──────────────────────────────────
info "Step 3/6 — Map service (voacap-service)"
if [ -d "$SVC_DIR/.git" ]; then
    git -C "$SVC_DIR" pull --ff-only || warn "could not update $SVC_DIR — keeping current version"
else
    git clone --depth=1 https://github.com/openhamclock/voacap-service.git "$SVC_DIR"
fi
ok "voacap-service in $SVC_DIR"
# The service kills a VOACAP run after 15 s — far too short for a
# Raspberry Pi (a 720x360 area run can take a minute there), which
# silently yields EMPTY maps. Raise it to 150 s.
sed -i 's/timeout=15,/timeout=150,/' "$SVC_DIR/app/area_map.py"
ok "VOACAP run timeout raised 15s -> 150s (slow hardware support)"
echo ""

# ── Step 4: uWSGI config (plain HTTP on localhost, no nginx needed) ───────────
info "Step 4/6 — Service configuration"
cat > "$UWSGI_INI" << EOF
[uwsgi]
plugins = python3
# http-socket (not "http"): Debian's uwsgi-core lacks the http-router
# plugin and silently ignores "http", then exits with "socket missing"
http-socket = 127.0.0.1:$PROP_PORT
chdir = $SVC_DIR/app
module = voacap_service:application
master = true
processes = 2
threads = 2
harakiri = 300
max-requests = 200
buffer-size = 8192
wsgi-disable-file-wrapper = true
env = VOACAP_BIN=/usr/local/bin/voacapl
env = VOACAP_AREA=$ITSHFBC
env = TMPDIR=/dev/shm
EOF
ok "uWSGI config: $UWSGI_INI (listens on 127.0.0.1:$PROP_PORT)"

cat > /etc/systemd/system/voacap-service.service << EOF
[Unit]
Description=Local VOACAP propagation map service (for N1MM Rotor Server)
After=network.target

[Service]
Type=simple
User=$INSTALL_USER
ExecStart=/usr/bin/uwsgi --ini $UWSGI_INI
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable voacap-service
systemctl restart voacap-service
ok "voacap-service installed and started"
echo ""

# ── Step 5: Quick test ─────────────────────────────────────────────────────────
info "Step 5/6 — Testing the service"
sleep 3
if curl -s --max-time 10 "http://127.0.0.1:$PROP_PORT/fetchVOACAPcapability.pl" | grep -qi voacap; then
    ok "Service answers on port $PROP_PORT"
else
    warn "No (recognisable) answer yet — check: journalctl -u voacap-service -n 30"
    warn "The first request can be slow while cartopy fetches coastline data."
fi
echo ""

# ── Step 6: Point the rotor server at the local service ───────────────────────
info "Step 6/6 — Switching the rotor web interface to the local server"
if [ -f "$CFG" ]; then
    if grep -q '^prop_server=' "$CFG"; then
        sed -i "s/^prop_server=.*/prop_server=127.0.0.1:$PROP_PORT/" "$CFG"
    else
        echo "prop_server=127.0.0.1:$PROP_PORT" >> "$CFG"
    fi
    # Throw away maps cached from the public server; fresh ones are fetched
    # locally within a minute
    rm -f /etc/n1mm_rotor_server/prop_*.map
    systemctl restart n1mm_rotor_web 2>/dev/null || true
    ok "prop_server=127.0.0.1:$PROP_PORT (n1mm_rotor_web restarted)"
else
    warn "Rotor config not found at $CFG — set prop_server=127.0.0.1:$PROP_PORT"
    warn "in the web UI config after installing the rotor server."
fi
echo ""

echo "====================================================="
echo -e "${GREEN}${BOLD} Local VOACAP server ready!${NC}"
echo "====================================================="
echo ""
echo " The propagation overlay now runs fully independent:"
echo "   service : systemctl status voacap-service"
echo "   logs    : journalctl -u voacap-service -f"
echo "   test    : curl -v 'http://127.0.0.1:$PROP_PORT/ham/HamClock/fetchVOACAPArea.pl?YEAR=2026&MONTH=10&UTC=12&TXLAT=52.1&TXLNG=5.3&PATH=0&WATTS=100&MHZ=14.10&TOA=3.0&MODE=19&WIDTH=100&HEIGHT=50' -o /tmp/prop_test.bin"
echo ""
echo " Switch back to the public server at any time: set"
echo "   prop_server=ohb.hamclock.app   in $CFG and restart n1mm_rotor_web."
echo ""
