# Versionsverlauf

## 2.1.1 — 2026-12-14

- Eislöwen-Tabelle kommt aus der offiziellen DEL2-Tabelle (del-2.org) statt aus
  OpenLigaDB, die dort unvollständige Spielstände lieferte. OpenLigaDB bleibt Rückfall.
- Neustart-Endpunkt akzeptiert die öffentliche Adresse über `X-Forwarded-Host`.

## 2.1.0 — 2026-12-14

- Dynamo Dresden: Tore ohne Spielminute (OpenLigaDB liefert `null`) lassen die Karte
  nicht mehr ausfallen.
- DEB-Frauen: Ein Spielplan ohne konkrete Paarungen zeigt einen Hinweis statt eines Fehlers.
- MotoGP: In der Winterpause werden Testfahrten als nächste Termine gezeigt und das
  letzte Rennen stammt notfalls aus der Vorsaison.
- DFB/DEB: Vergangene Termine ohne Ergebnis erscheinen nicht mehr als „anstehend“.
- Bei Quellenausfall bleibt der letzte bekannte Stand einer Karte sichtbar (Hinweis „Quelle gestört“).
- `/api/v1/health` meldet Version, Laufzeit und Fehler je Team; Saisonwechsel nutzt deutsche Zeit.
- Neustart-Endpunkt prüft die Herkunft exakt; Fokus kehrt nach dem Schließen des Detailfensters zurück.

## 2.0.10 — 2026-10-24

- Der vorhandene Neustart des Website-Gate startet nun auch die Liveticker-API
  kontrolliert neu. Damit steht der neue Web-Neustart auch nach einem Altprozess
  zuverlässig zur Verfügung.

## 2.0.9 — 2026-10-24

- Im API-Bereich der geschützten Liveticker-Seite gibt es nun „API neu starten“.
  Der Dialog verlangt eine ausdrückliche Bestätigung und löst anschließend den
  kontrollierten NAS-Neustart mit Protokolleintrag aus.

## 2.0.8 — 2026-10-24

- Der NAS-Startablauf führt für die Liveticker-API nun einen echten Neustart
  aus. Ein gesund antwortender Altprozess kann damit keine neuen API-Felder
  (wie Tabellenplatz und Logos) mehr verdecken.

## 2.0.7 — 2026-10-24

- Teamkarten und Detailansichten zeigen den aktuellen Tabellenplatz, Punkte,
  Spiele und die Anzahl der Ligateams für NHL, Liiga, PENNY DEL, DEL2,
  Bundesliga und 2. Bundesliga.
- Der Tabellenplatz wird aus offiziellen Ranglisten bezogen und nicht aus der
  letzten Ergebnisserie abgeleitet.

## 2.0.6 — 2026-10-24

- Browser-Fallback für alle 37 Mannschaften ergänzt, deren Felder vom noch
  laufenden älteren API-Prozess leer ausgeliefert werden. Damit zeigen auch
  historische Detailspiele — etwa gegen die Starbulls Rosenheim — ihr echtes
  Vereinslogo ohne einen Serverneustart.

## 2.0.5 — 2026-10-24

- Vollständiger Logo-Audit über die angebundenen Spielpläne: Vereins-, Gegner-
  und Länderbilder werden nun auch für historische, internationale und
  Fallback-Ansetzungen durchgängig ergänzt.
- Straubing-Gegner aus dem vollständigen Plan (inklusive Mountfield, Motor
  České Budějovice und Black Wings Linz) erhalten eigene Bildzuordnungen.
- Unbekannte Straubing-Kürzel können nicht mehr versehentlich die HTML-Startseite
  als Bild-URL ausliefern; stattdessen greift sauber der sichtbare Browser-Badge.

## 2.0.4 — 2026-10-24

- Große Kartenlogos werden nun aus der aktuellen Begegnung abgeleitet, wenn
  das API-Teamobjekt noch kein eigenes Logo enthält.
- Verlässliche Fallback-Zuordnungen für Straubing, Augsburg, Dresden, Freiburg
  und Länderflaggen ergänzen die Live-Daten ohne Serverneustart.

## 2.0.3 — 2026-10-24

- Vereinslogos für Straubing und Gegner sowie DEL2-Spiele wieder in die
  Python-Parser übernommen.
- Marc Márquez verwendet ein Fahrerportrait; fehlende oder nicht erreichbare
  externe Logos werden im Browser als eindeutige Team-Badges dargestellt.

## 2.0.2 — 2026-10-24

- Langsame externe Quellen aktualisieren den Python-Snapshot nun im Hintergrund.
  Bereits vorhandene Ticker-Daten werden ohne Wartezeit ausgeliefert.
- Die Oberfläche fragt bei einem leeren Start-Snapshot nach fünf Sekunden
  erneut an, statt bis zum normalen Aktualisierungsintervall zu warten.

## 2.0.1 — 2026-10-24

- Korrektur für fehlende nächste Termine: API und Browser verwenden nun
  einheitlich den ersten Eintrag aus `upcoming`, falls `next` fehlt.
- Dadurch erscheinen Karten und Agenda wieder identisch, auch während ein
  älterer API-Prozess noch einen gecachten Snapshot ausliefert.

## 2.0.0 — 2026-10-24

- Komplettes Server-, API-, Cache-, Datenquellen- und Logging-Backend von Node.js nach Python 3 migriert.
- Die Browser-Oberfläche bezieht ihre Daten ausschließlich aus der Python-API; der frühere Browser-Datenabruf entfällt.
- NAS-Startverwaltung auf `python3 server.py` umgestellt, ohne externe Python-Abhängigkeiten.

## 1.2.0 — 2026-10-20

- API-Bereich mit Status, Einstellungen, Endpunktübersicht und Anleitung direkt
  in die Liveticker-Seite integriert.
- JSON-API wird mit dem NAS-Startablauf gestartet und hinter dem geschützten
  Liveticker-Link an `api/v1/*` durchgereicht.

## 1.1.2 — 2026-10-20

- Geschützte Liveticker-Links leiten nun auch die offiziellen DEB- und
  DFB-Quellen weiter; zuvor endeten diese Abrufe hinter einem Token-Link mit 404.
- Datenabrufe verwenden `no-store`; beim Wechsel zurück in einen Browser-Tab
  wird sofort aktualisiert.
- Das Gate liefert Projektdateien mit `Cache-Control: no-cache`, damit eine
  aktuelle `data.js` und `app.js` nicht im Browser hängen bleibt.

## 1.1.1 — 2026-10-17

- Straubing Tigers nutzt jetzt den offiziellen Vereins-Spielplan statt eines Platzhalters.
- Tappara nutzt die offizielle Liiga-API statt eines Platzhalters.
- Der NAS-Gate enthält dafür eng begrenzte, gecachte Durchreicher; die Spiele
  erscheinen mit kommenden Begegnungen, Ergebnishistorie und verfügbarer Form.

## 1.1.0 — 2026-10-17

- Website und JSON-API können gemeinsam mit `node api-server.js` betrieben werden.
- Linux-Startskript für den gemeinsamen Betrieb auf einer Ugreen NAS ergänzt.
- Das Frontend verwendet bevorzugt `/api/v1/ticker` und nutzt bei statischem Hosting den bisherigen Direktabruf als Rückfall.
- Strukturierte Server-Logs liegen unter `logs/liveticker-api.log`.
- Browserfehler und Probleme einzelner Datenquellen werden in `localStorage` protokolliert und über `window.LivetickerLog.entries()` abrufbar gemacht.
- API, statische Dateiauslieferung und Pfadauflösung gegen Directory-Traversal abgesichert.
- Dokumenttitel, Statusmeldungen, Ladezustand und Detaildialog für bessere Zugänglichkeit korrigiert; ein Aufruf ohne abschließenden Slash wird auf `/liveticker/` umgeleitet.
- Marc Márquez korrekt als MotoGP-Fahrer bezeichnet; ESPN als unabhängige Rückfallquelle für Bayern und Dynamo ergänzt.
- Archiv der letzten zehn abgeschlossenen Spiele je Team in die Detailansicht aufgenommen.

## 1.0.0 — 2026-10-16

- Erste Fassung des Livetickers mit DEL2, NHL, Bundesliga, 2. Bundesliga und MotoGP.
