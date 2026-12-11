# Netz-Party

Handy-Partyspiel für 3–10 Leute. Jeder spielt mit dem eigenen Handy im Browser, keine App nötig.

**Ablauf:** Jeder bekommt eine Schreib-Aufgabe → der Text geht an jemand anderen, der ihn für einen neuen Kontext verdreht → alle bewerten das Ergebnis (🙂 😂 🤣) → Punkte. 1–3 Runden.

## Starten

```powershell
npm install
npm start
```

Der Server zeigt beim Start die Adressen an, z. B. `http://192.168.2.214:3000`.

## Wie kommen die Handys ran?

**A) Alle im selben WLAN** (z. B. Ferienhaus): Laptop mit dem Server ins WLAN, die anderen öffnen die `Im WLAN:`-Adresse. Windows fragt beim ersten Start nach der Firewall, dort "Privates Netzwerk" erlauben.

**B) Laptop als Hotspot:** Windows-Einstellungen → Netzwerk → Mobiler Hotspot. Alle verbinden sich damit und öffnen die Adresse.

**C) Mit Internet, ohne gemeinsames WLAN** (Handy-Daten): Server per Tunnel erreichbar machen, z. B.
`cloudflared tunnel --url http://localhost:3000` und den `https://….trycloudflare.com`-Link an alle schicken.

**D) Dauerhaft online:** Der Ordner läuft auf jedem Node-Hoster (Render, Railway, Fly.io …). Start-Befehl `npm start`, Port kommt aus `PORT`.

## Anpassen

Aufgaben stehen in `content.js` (`WRITE_PROMPTS`, `TWIST_PROMPTS`). Zeiten und Spielerzahl oben in `server.js`.
