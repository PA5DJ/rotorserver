# N1MM Rotor Server — Installatiehandleiding

De volledige handleiding met plaatjes staat (in het Engels) op de website: **[rotorserver.ham4life.com/documentation.html](https://rotorserver.ham4life.com/documentation.html)**

Je kunt op twee manieren installeren:

- **Raspberry Pi-image** (makkelijkst): zet het op een SD-kaart en volg de wizard in je browser. Die is er ook in het Nederlands. [Downloaden](https://github.com/PA5DJ/rotorserver/releases/latest) · [Raspberry Pi image](https://rotorserver.ham4life.com/documentation.html#sd-image).
- **Installatiescript**: voor een bestaand Raspberry Pi OS-, Debian- of Ubuntu-systeem. Dat staat in deze handleiding.

---

## Wat heb je nodig?

- Een Raspberry Pi of pc met een Linux op basis van Debian en `sudo`-rechten. Een bureaublad is niet nodig, Raspberry Pi OS Lite is genoeg
- Een internetverbinding tijdens de installatie
- Een seriële USB-poort voor elke rotorcontroller
- Een vast IP-adres, want N1MM Logger moet de server steeds op hetzelfde adres vinden. Het makkelijkst is een vast adres (DHCP-reservering) in je router

## Installeren

```bash
sudo apt install git
git clone https://github.com/PA5DJ/rotorserver.git
cd rotorserver
sudo bash install.sh
```

Het script bouwt de software, installeert de rotorserver en de webinterface als diensten die vanzelf starten, en geeft je account toegang tot de seriële USB-poorten. Aan het eind vraagt het of je ook een lokale VOACAP-server voor de propagatiekaarten wilt. Dat duurt langer; het kan ook later met `sudo bash setup_prop.sh`.

**Log uit en weer in** als het script klaar is.

## Instellen in de browser

Open `http://<ip-adres>/`; het script toont het adres aan het eind. De webinterface biedt eerst aan om een beheerdersaccount te maken. Klik daarna op het tandwiel:

1. **Rotors** → **+ Add rotor**: naam, USB-poort, protocol (`YAESU` voor GS-232A/B of `PROSISTEL`) en baudrate, meestal 9600.
2. **Meteo**: de locatie van je station en een of meer weerbronnen, de beste bovenaan.
3. **Storm**: de windkracht waarbij de antennes in de wind draaien. Vink *Include in storm* aan bij elke rotor die meedoet.
4. **SMTP**: je uitgaande mail, voor berichten en wachtwoordherstel (niet verplicht).

Klik op **Save & restart server** als je klaar bent.

> **Gebruik altijd dezelfde USB-poort.** De server herkent een rotorcontroller aan de fysieke USB-poort, ook via een hub. Verplaats je de controller of de hub, kies dan de nieuwe poort bij de instellingen van de rotor.

## N1MM Logger+

Open **Config → Configure Ports, Mode Control, Winkey, etc.**

- Tabblad **Broadcast Data**: zet de regel voor de rotor aan en vul het adres van de rotorserver in met poort 12040, bijvoorbeeld `192.168.1.50:12040`.
- Tabblad **Antennas**: vul **Rotor Description** in bij elke antenne met een rotor. Die moet precies gelijk zijn aan de naam in de rotorserver, ook de hoofdletters. Gebruik namen zonder spaties, bijvoorbeeld `HF-Beam`.

**N1MM Rotor Client op dezelfde pc?** Maar één programma kan luisteren op poort 13010. Zet bij Settings → Server **Broadcast port 2** op `13011` en kies 13011 in N1MM Rotor Client.

## Updates

**Update** knippert in de menubalk als er een nieuwe versie is. Klik erop om te zien wat er nieuw is en om te installeren. Je instellingen blijven bewaard, en de vorige versie komt terug als de nieuwe niet start.

Versie 2.16 en ouder hebben deze knop niet. Werk die één keer met de hand bij:

```bash
git clone https://github.com/PA5DJ/rotorserver.git
cd rotorserver
sudo bash update.sh
```

## Handige commando's

```bash
systemctl status n1mm_rotor_server n1mm_rotor_web        # draaien de diensten?
journalctl -u n1mm_rotor_server -u n1mm_rotor_web -f     # het logboek volgen
sudo bash setup_prop.sh                                  # lokale VOACAP-server
sudo bash setup_ssl.sh <domein> [e-mail]                 # HTTPS, publiek domein nodig
sudo bash uninstall.sh                                   # de software verwijderen
```

## Werkt er iets niet?

Open eerst de **statuspagina** (hartslag-icoon in de menubalk). Die toont welk onderdeel een probleem heeft en vaak ook waarom.

- **Een rotor is offline**: staat de controller aan en zit hij in dezelfde USB-poort als bij het toevoegen? Ben je na de installatie uit- en weer ingelogd?
- **N1MM Logger draait de antenne niet**: controleer het adres en poort 12040, en vergelijk de rotornamen letter voor letter.
- **N1MM Logger toont de stand niet**: de pc en de server moeten in hetzelfde netwerk zitten, en de firewall van de pc moet UDP-poort 13010 toelaten.
- **De stand wijkt een paar graden af**: corrigeer dat met **Heading offset** bij de instellingen van de rotor.
- **Opnieuw beginnen**: Settings → Server → **Reset to defaults**. Dit wist alle instellingen.

Meer antwoorden: [rotorserver.ham4life.com/documentation.html#troubleshoot](https://rotorserver.ham4life.com/documentation.html#troubleshoot)
