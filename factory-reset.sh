#!/bin/bash
# =============================================================================
# N1MM Rotor Server — Reset to defaults
# Wipes rotors, accounts, settings, history and log; the programs stay.
# On the SD card image also the network, host name and SSH, and the setup wizard
# opens again after the restart. On other systems those are left alone.
# Started by n1mm_rotor_reset.service when the web interface asks for it.
# By hand:  sudo /usr/local/lib/n1mm_rotor_server/factory-reset.sh --yes
# =============================================================================
set -euo pipefail
CFG_DIR=/etc/n1mm_rotor_server
CONF=$CFG_DIR/n1mm_rotor_server.conf
LOG=/var/log/n1mm_rotor_server.log
WIZARD=/usr/local/lib/rotor-setup/rotor_setup.py
DONE_FLAG=/var/lib/rotor-setup/done

[ "$EUID" -eq 0 ] || { echo "Please run with sudo"; exit 1; }
[ "${1:-}" = "--yes" ] || { echo "This wipes all settings. Run with --yes to confirm."; exit 1; }
OWNER=$(stat -c %U:%G "$CFG_DIR")

# reset.request goes last: after a power cut half way the reset starts again
rm -f "$CFG_DIR/update.request"
systemctl stop n1mm_rotor_web n1mm_rotor_server || true

rm -f "$CONF" "$CONF".* "$CFG_DIR"/wind_hist.dat "$CFG_DIR"/web_tokens* "$CFG_DIR"/prop_*.map
# The same start as install.sh
{
    printf 'cmd_port=12040\nbcast_port=13010\nbcast_port2=0\nbcast_addr=255.255.255.255\nidle_ms=1000\nmoving_ms=200\nnum_rotors=0\n'
    printf '\n# Web interface\nweb_enabled=1\nweb_port=80\nweb_password=\n'
    # A VOACAP server on this machine stays in use
    if [ -f /etc/systemd/system/voacap-service.service ]; then echo 'prop_server=127.0.0.1:8089'; fi
} > "$CONF"
chown "$OWNER" "$CONF"
chmod 664 "$CONF"
if [ -f "$LOG" ]; then : > "$LOG"; fi
echo "Settings are back to the defaults"

if [ -f "$WIZARD" ]; then
    rm -f "$DONE_FLAG" "${DONE_FLAG%/*}/welcome-mail"
    systemctl disable ssh || true
    passwd -l "${OWNER%%:*}" || true
    echo rotorserver > /etc/hostname
    sed -i 's/^127\.0\.1\.1.*/127.0.1.1\trotorserver/' /etc/hosts
    for c in rotor-wifi rotor-eth; do nmcli con delete "$c" || true; done
    rm -f "$CFG_DIR/reset.request"
    sync
    echo "Restarting into the setup wizard"
    systemctl reboot
else
    systemctl start n1mm_rotor_server n1mm_rotor_web
fi
