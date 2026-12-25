# N1MM Rotor Server — Installation Guide

The full manual with pictures is on the website: **[rotorserver.ham4life.com/documentation.html](https://rotorserver.ham4life.com/documentation.html)**

There are two ways to install:

- **Raspberry Pi image** (easiest): write it to an SD card and follow the setup wizard in your browser. [Download](https://github.com/PA5DJ/rotorserver/releases/latest) · [Raspberry Pi image](https://rotorserver.ham4life.com/documentation.html#sd-image).
- **Install script**: for an existing Raspberry Pi OS, Debian or Ubuntu system. That is what this guide describes.

---

## What you need

- A Raspberry Pi or PC with a Debian-based Linux and `sudo` access. A desktop is not needed, Raspberry Pi OS Lite is enough
- An internet connection during the installation
- A USB serial port for every rotor controller
- A fixed IP address, because N1MM Logger has to find the server at the same address every time. The easiest way is a fixed address (DHCP reservation) in your router

## Install

```bash
sudo apt install git
git clone https://github.com/PA5DJ/rotorserver.git
cd rotorserver
sudo bash install.sh
```

The installer builds the software, installs the rotor server and the web interface as services that start by themselves, and gives your account access to the USB serial ports. At the end it asks whether you also want a local VOACAP server for the propagation maps. That takes longer; you can also do it later with `sudo bash setup_prop.sh`.

**Log out and back in** when the installer has finished.

## Set up in the browser

Open `http://<ip-address>/`; the installer shows the address at the end. The web interface first offers to create an administrator account. After that, click the gear icon:

1. **Rotors** → **+ Add rotor**: name, USB port, protocol (`YAESU` for GS-232A/B or `PROSISTEL`) and baud rate, usually 9600.
2. **Meteo**: the location of your station and one or more weather sources, the best one at the top.
3. **Storm**: the wind force from which the antennas turn into the wind. Tick *Include in storm* for every rotor that takes part.
4. **SMTP**: your outgoing mail, for messages and password recovery (optional).

Click **Save & restart server** when you are done.

> **Always use the same USB port.** The server recognises a rotor controller by the physical USB port, also through a hub. If you move the controller or the hub, choose the new port in the rotor settings.

## N1MM Logger+

Open **Config → Configure Ports, Mode Control, Winkey, etc.**

- **Broadcast Data** tab: turn on the rotor entry and fill in the address of the rotor server with port 12040, for example `192.168.1.50:12040`.
- **Antennas** tab: fill in **Rotor Description** for every antenna with a rotor. It must be exactly the same as the name in the rotor server, including capitals. Use names without spaces, for example `HF-Beam`.

**N1MM Rotor Client on the same PC?** Only one program can listen on port 13010. Set **Broadcast port 2** to `13011` in Settings → Server, and choose 13011 in N1MM Rotor Client.

## Updates

**Update** blinks in the menu bar when there is a new version. Click it to see what is new and to install it. Your settings are kept, and the previous version comes back if the new one does not start.

Version 2.16 or older does not have this button. Update it once by hand:

```bash
git clone https://github.com/PA5DJ/rotorserver.git
cd rotorserver
sudo bash update.sh
```

## Useful commands

```bash
systemctl status n1mm_rotor_server n1mm_rotor_web        # are the services running?
journalctl -u n1mm_rotor_server -u n1mm_rotor_web -f     # follow the log
sudo bash setup_prop.sh                                  # local VOACAP server
sudo bash setup_ssl.sh <domain> [email]                  # HTTPS, needs a public domain
sudo bash uninstall.sh                                   # remove the software
```

## Something not working?

Open the **status page** (pulse icon in the menu bar) first. It shows which part has a problem and often why.

- **A rotor is offline**: is the controller on, and is it in the same USB port as when you added it? Did you log out and back in after the installation?
- **N1MM Logger does not move the antenna**: check the address and port 12040, and compare the rotor names letter by letter.
- **N1MM Logger does not show the heading**: the PC and the server must be in the same network, and the firewall of the PC must allow UDP port 13010.
- **The heading is a few degrees off**: correct it with **Heading offset** in the rotor settings.
- **Start over**: Settings → Server → **Reset to defaults**. This wipes all settings.

More answers: [rotorserver.ham4life.com/documentation.html#troubleshoot](https://rotorserver.ham4life.com/documentation.html#troubleshoot)
