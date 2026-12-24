#!/bin/bash
# =============================================================================
# N1MM Rotor Server — Self-updater
# Installs the newest version from the public repository, keeping the config.
# Started by n1mm_rotor_update.service when the web interface asks for it.
# When the new version does not come up, the old one is put back.
# By hand:  sudo /usr/local/lib/n1mm_rotor_server/selfupdate.sh
# =============================================================================
set -euo pipefail

URL=${ROTOR_UPDATE_TAR:-https://codeload.github.com/PA5DJ/rotorserver/tar.gz/refs/heads/main}
CFG_DIR=/etc/n1mm_rotor_server
WWW_DIR=$CFG_DIR/www
BIN_DIR=/usr/local/bin
LOG=/var/log/n1mm_rotor_server.log
PROGRESS=/run/n1mm_rotor_update
TARGET=n1mm_rotor_server
WEB=n1mm_rotor_web

[ "$EUID" -eq 0 ] || { echo "Please run with sudo"; exit 1; }

DONE=0
WORK=$(mktemp -d /var/tmp/rotor-update.XXXXXX)
REASON="see: sudo journalctl -u n1mm_rotor_update"

log()  { echo "$*"; if [ -f "$LOG" ]; then echo "[$(date '+%F %T')] Update: $*" >> "$LOG"; fi; }
# Whole file in one go (rename), so the web interface never reads half a line
say()  { echo "$*" > "$PROGRESS.tmp"; chmod 644 "$PROGRESS.tmp"; mv "$PROGRESS.tmp" "$PROGRESS"; }
fail() { REASON=$*; exit 1; }
finish() {
    rm -rf "$WORK"
    [ "$DONE" = 1 ] || { say "failed $REASON"; log "failed: $REASON"; }
}
trap finish EXIT

version_in() { sed -nE 's/^#define VERSION +"([0-9.]+)".*/\1/p' "$1" | head -n1; }

# The new version must answer on the web port and the server must stay up
PORT=$(sed -n 's/^web_port=//p' "$CFG_DIR/$TARGET.conf" | tr -d '\r' | tail -n1)
running() { curl -s --max-time 3 "http://127.0.0.1:${PORT:-80}/api/status" | sed -nE 's/.*"version":"([0-9.]+)".*/\1/p'; }
healthy() { # version
    local i
    for i in $(seq 20); do
        if [ "$(running || true)" = "$1" ] && systemctl is-active --quiet "$TARGET"; then return 0; fi
        sleep 1
    done
    return 1
}

say "5 Downloading"
rm -f "$CFG_DIR/update.request"     # after the first progress: no gap in between
curl -fsSL --retry 2 --max-time 300 -o "$WORK/src.tar.gz" "$URL" || fail "download failed, is there an internet connection?"
mkdir "$WORK/src"
tar -xzf "$WORK/src.tar.gz" -C "$WORK/src" --strip-components=1 --no-same-owner || fail "the download is damaged"
cd "$WORK/src"
for f in Makefile update.sh selfupdate.sh factory-reset.sh $TARGET.c $WEB.c www/index.html www/app.js; do
    [ -s "$f" ] || fail "the download is not complete ($f is missing)"
done
sed -i 's/\r$//' ./*.sh Makefile ./*.service ./*.path

NEW=$(version_in $WEB.c)
[ -n "$NEW" ] && [ "$NEW" = "$(version_in $TARGET.c)" ] || fail "the download has no clear version number"
OLD=$(running || true)
if [ -n "$OLD" ] && [ "$(printf '%s\n%s\n' "$OLD" "$NEW" | sort -V | tail -n1)" = "$OLD" ]; then
    log "version $OLD is already the newest"
    DONE=1; say "100 Finished"; exit 0
fi

say "15 Saving the current version"
mkdir "$WORK/old"
cp -p "$BIN_DIR/$TARGET" "$BIN_DIR/$WEB" "$WORK/old/"
cp -rp "$WWW_DIR" "$WORK/old/www"

say "25 Building and installing"
log "installing version $NEW${OLD:+ (was $OLD)}"
ok=1
SUDO_USER=$(stat -c %U "$CFG_DIR") bash update.sh </dev/null || ok=0
if [ "$ok" = 1 ]; then
    say "90 Checking"
    healthy "$NEW" || ok=0
fi
if [ "$ok" = 0 ]; then
    say "90 Restoring the previous version"
    systemctl stop "$WEB" "$TARGET" || true
    install -m 755 "$WORK/old/$TARGET" "$WORK/old/$WEB" "$BIN_DIR/"
    cp -rp "$WORK/old/www/." "$WWW_DIR/"
    systemctl start "$TARGET" "$WEB" || true
    fail "version $NEW did not work, the previous version is back"
fi

# A copy of the source in the home folder (the SD card image has one): keep it the
# same, or running update.sh there by hand would bring the old version back.
USER_NAME=$(stat -c %U "$CFG_DIR")
HOME_SRC=$(getent passwd "$USER_NAME" | cut -d: -f6)/n1mm_rotor_server
if [ -f "$HOME_SRC/$WEB.c" ] && [ ! -e "$HOME_SRC/.git" ]; then
    cp -r "$WORK/src/." "$HOME_SRC/"
    chown -R "$USER_NAME": "$HOME_SRC"
fi

DONE=1
log "version $NEW is installed"
say "100 Finished"
