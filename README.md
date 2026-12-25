# N1MM Rotor Server

Antenna rotor control server for **N1MM Logger+**, with storm protection, weather, VOACAP propagation maps and a web interface. For the Raspberry Pi, or any other Debian-based Linux system.

**Website, manual and pictures: [rotorserver.ham4life.com](https://rotorserver.ham4life.com/)**

![N1MM Rotor Server — rotor cards with propagation maps](https://rotorserver.ham4life.com/images/main-dark.webp)

## What it does

N1MM Rotor Server sits between your rotor controllers and your network. N1MM Logger sends it heading commands; the server turns the rotor and continuously broadcasts the current heading back. It also watches the wind and turns your antennas to a safe direction when a storm is coming. You set up and control everything in the **web interface**.

## Features

- Up to **16 rotors** over USB serial: **Yaesu GS-232A/B** and **Prosistel CBOX 2003**
- **N1MM Logger+** over UDP, with a second broadcast port for N1MM Rotor Client
- **Raspberry Pi image with setup wizard**: no screen, keyboard or command line needed
- **VOACAP propagation map** under every compass, calculated on your own system or by a public server
- **Storm protection** from the wind force you choose, with settings per rotor
- **Weather** from Open-Meteo, yr.no, OpenWeatherMap, WeatherAPI or your own Ecowitt station; when one stops, the next takes over
- **48-hour history** of wind and weather
- **Antenna map** on a grid or a satellite picture, with live direction lines
- **Status page** with the live state of every rotor and service, and a **log** with filters
- **Accounts** with three roles, and **e-mail** for messages and password recovery
- **Updates with one click**, with the previous version as a safety net
- Dark and light theme, works on a phone and installs as an app

| Status page | Update | Weather |
|---|---|---|
| ![Status page](https://rotorserver.ham4life.com/images/status.webp) | ![Update](https://rotorserver.ham4life.com/images/update.webp) | ![Weather](https://rotorserver.ham4life.com/images/meteo.webp) |

## Installation

### Raspberry Pi image (easiest)

1. **[Download the image](https://github.com/PA5DJ/rotorserver/releases/latest)** (`.img.xz`, for the Raspberry Pi 3, 4, 5 and Zero 2 W, SD card of 8 GB or larger).
2. Write it to the SD card with [Raspberry Pi Imager](https://www.raspberrypi.com/software/): **Use custom**, no need to unpack. Skip the settings of Imager itself.
3. Start the Pi and open <http://rotorserver.local/>. No network cable? Join the Wi-Fi network **RotorServer-Setup**, password **rotorserver**.
4. Follow the [setup wizard](https://rotorserver.ham4life.com/documentation.html#wizard).

### Install script

On an existing Raspberry Pi OS, Debian or Ubuntu system:

```bash
git clone https://github.com/PA5DJ/rotorserver.git
cd rotorserver
sudo bash install.sh
```

Then open `http://<ip-address>/` in your browser. See the installation guide in [English](INSTALL.md) or [Dutch](INSTALL.nl.md).

**Updating:** click **Update** in the menu bar when it blinks. Your settings are kept.

## How it works

```
N1MM Logger                    N1MM Rotor Server              Rotor controller
───────────────     UDP        ─────────────────     USB      ─────────────────
  Send GOTO    ──────────────▶   Move rotor     ──────────▶   Yaesu GS-232 /
  Receive pos  ◀──────────────   Broadcast pos  ◀──────────   Prosistel
```

- N1MM Logger sends an XML heading command to **port 12040**
- The server turns the rotor and broadcasts the heading on **port 13010**, and optionally on a second port

## N1MM Logger+ settings

In **Config → Configure Ports, Mode Control, Winkey, etc.**:

- **Broadcast Data** tab: turn on the rotor entry, with the address of the server and port 12040
- **Antennas** tab: **Rotor Description** is exactly the name of the rotor in N1MM Rotor Server, including capitals

## Changes

See the [changelog](CHANGELOG.md).
