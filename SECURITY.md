# Sicherheitsrichtlinie – StagePilot

Hersteller: Stephan Zander, Königspfad 13, 52353 Düren · Website und Updates: https://stebe242.github.io/stagepilot-app/

## Unterstützte Versionen

| Version | Sicherheitsupdates |
|---|---|
| 1.x (jeweils neueste) | ✅ mindestens 5 Jahre ab Kauf, nicht kürzer als bis 31.12.2031 |

## Komponenten

- **App:**
  - Eine HTML-Datei bzw. installierbare Web-App. Strenge Inhaltssicherheitsrichtlinie (CSP), keine Skripte von fremden Servern.
  - Mitgelieferte Fremdkomponenten nur für die Texterkennung beim Einlesen von Ridern und Belegen (werden erst bei Bedarf geladen): pdf.js und tesseract.js. Vollständige Liste mit Versionen und Lizenzen in der Software-Stückliste `sbom.cdx.json`.
  - Verbindungen nur zum Betriebs-Server und, falls eingeschaltet, zur Adresssuche (photon.komoot.io, routing.openstreetmap.de).
- **Server (Team-Betrieb):**
  - Supabase-Projekt in der EU (PostgreSQL mit Row Level Security). Schema: `server/schema.sql`.
  - Der Server speichert Fachdaten Ende-zu-Ende-verschlüsselt. Ausnahme: Termine für ein freiwillig eingeschaltetes Kalender-Abo.
  - Unverschlüsselt sind nur: E-Mail-Adressen der Konten, Rollen, Zuweisungen, Zeitstempel und der Betriebsname.

## Sicherheitslücke melden

Bitte melden Sie vermutete Sicherheitslücken **vertraulich** an: **st.zander@gmx.de**

Hilfreich sind:
- die betroffene Version (in der App unter „Info & Sicherheit“)
- eine Beschreibung und die Schritte, um das Problem nachzuvollziehen
- die möglichen Auswirkungen

Bitte senden Sie keine echten Kundendaten mit.

## Unser Vorgehen

1. Eingangsbestätigung innerhalb von **3 Werktagen**
2. Erste Bewertung innerhalb von **10 Werktagen**
3. Behebung und kostenloses Sicherheitsupdate so schnell wie möglich, abhängig vom Schweregrad
4. Veröffentlichung eines Sicherheitshinweises nach Verfügbarkeit des Updates. Auf Wunsch nennen wir Sie als Melder.
5. Aktiv ausgenutzte Schwachstellen melden wir gemäß Art. 14 der Verordnung (EU) 2024/2847 an die zuständigen Stellen.

Wir verzichten auf rechtliche Schritte gegen Personen, die in gutem Glauben und im Rahmen dieser Richtlinie Schwachstellen melden.

## security.txt

Veröffentlicht unter https://stebe242.github.io/stagepilot-app/.well-known/security.txt:

```
Contact: mailto:st.zander@gmx.de
Expires: 2027-12-04T00:00:00Z
Preferred-Languages: de, en
Policy: https://stebe242.github.io/stagepilot-app/SECURITY.md
Canonical: https://stebe242.github.io/stagepilot-app/.well-known/security.txt
```
