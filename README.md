# 🥐 WerMachtWas

Einfaches Listen-Tool für Klassen (z. B. **Klassenfrühstück**, Ausflug, Mitbringliste).
Eine `index.html` auf **GitHub Pages** + **Supabase** als Datenbank. Kein Next.js, kein Framework, kein Build.

## Server
Jede Klasse/Gruppe hat einen eigenen **Server** mit eigenem Link und eigenen Passwörtern:

| Link | Was |
|------|-----|
| `…/WerMachtWas/` | Startseite: Server auswählen (gelistete Server, zuletzt benutzter oben, Link-Name eingeben) |
| `…/WerMachtWas/klasse8t` | ein Server, z. B. Klasse 8T (früher die Startseite) |
| `…/WerMachtWas/meine-seite` | persönliche Seite mit eigenen Tierlists (für jeden anders) |
| `…/WerMachtWas/admin` | Verwaltung: Server anlegen, umbenennen, löschen, Passwörter vergeben |

Die Verwaltung nutzt ein eigenes **Haupt-Admin-Passwort** (auf der Admin-Seite unten änderbar).
Pro Server lässt sich einstellen, ob er auf der Startseite erscheint.

## Rollen pro Server
- **Mitglieder**: Einträge hinzufügen, **eigene** Einträge abhaken und löschen
- **Admins**: zusätzlich Listen erstellen, **bearbeiten** (Name, Datum, Notiz, Symbol) und löschen, alle Einträge abhaken und löschen
- **Für andere eintragen**: Admins wählen unter dem Eintragen-Feld „Für wen?“ – eine Person, die schon einen Namen hat, oder „➕ Neue Person“ (dann wird der Name nur **vorgemerkt**). Meldet sich später jemand mit genau diesem Namen an (Name eingeben oder Schulplaner), bekommt er den Namen samt allen Einträgen; in der Namens-Abfrage stehen vorgemerkte Namen zum Antippen. Vorgemerkte Namen können Admins unter 🗑️ → Namen wieder entfernen
- Nach dem Datum bleibt eine Liste noch 5 Tage stehen, danach sehen sie nur noch Admins
- Papierkorb: Nach dem Löschen kurz „Rückgängig“, Admins können Gelöschtes 7 Tage lang wiederherstellen
- Geräte sperren: Admins sehen pro Eintrag einen anonymen Gerätecode (gleiche Farbe = gleiches Gerät) und können Geräte sperren
- Ordnung: Einträge werden automatisch in Kategorien sortiert (Admins können korrigieren), Sortieren nach Kategorie/A–Z/Person/Neueste, Suchfeld, Hinweis bei doppelten Einträgen
- Info-Listen („📌 Infos & Links“): nur Admins posten Texte und Links, alle anderen lesen; Links werden automatisch klickbar
- „Sichtbar ab“: Listen können für einen späteren Zeitpunkt geplant werden – vorher sehen sie nur Admins
- **Meine Seite** (`…/meine-seite`): eigene Tierlists (S/A/B/C/D, Reihen umbenennbar, Ziehen oder Antippen) – gleicher Link für alle, aber jeder sieht nur seine eigenen (gespeichert im Browser)
- **Ohne Passwort betreten**: Ein Server braucht kein „Passwort für alle“ – dann kommt jeder mit dem Link direkt rein, nur Admins melden sich mit dem Admin-Passwort an (Knopf „👑 Admin-Anmeldung“). Einstellbar beim Anlegen/Bearbeiten auf /admin und in ⚙️ Server (dort mit aktuellem Admin-Passwort)
- **Mit Schulplaner anmelden**: echte Namen mit ✓ aus dem Schulplaner (schulplaner.cyou). **Pro Server ein-/ausschaltbar** (/admin oder ⚙️ Server), sofern der Schulplaner eingerichtet ist. Einrichtung: Schlüssel im Schulplaner unter Verwaltung → Einstellungen → „WerMachtWas“, eintragen auf /admin. Übertragen werden nur Name und Kennung (unterschriebener, 2 Minuten gültiger Ausweis, einmal benutzbar)
- **Admin mit Schulplaner-Konto**: Wer als Admin eingeloggt ist und sich dann über 👤 mit dem Schulplaner verbindet, nimmt die Admin-Rechte mit; sonst über 👤 → „Admin freischalten“ mit dem Admin-Passwort. Liste und Entfernen unter ⚙️ Server
- Feste Namen: Beim ersten Öffnen gibt jede Person einmal ihren Namen an (pro Server eindeutig); er steht automatisch bei allen Einträgen. Admins können Namen in der Moderation zurücksetzen
- Mitmach-Listen („👥 Mitmachen“): Admins legen Unterlisten an (optional mit Höchstzahl), alle tragen sich per Knopf ein. Admins können über „👤 Andere Person eintragen“ (Fenster) auch andere eintragen – bekannte Namen oder neue Person (vorgemerkter Name wie oben)
- Schicht-Listen („🕗 Schichten“): Admins legen Schichten mit Uhrzeit (von–bis) und benötigter Personenzahl an (z. B. „Aufbau 08:00–10:00, 2 Personen“), alle tragen sich per Knopf ein. Sortiert nach Beginn, Fortschrittsbalken „x von y Plätzen besetzt“. Wer schon in einer zeitlich überlappenden Schicht derselben Liste steht, kann sich nicht zusätzlich eintragen (Schichten, die direkt aneinander anschließen, gehen). Admins können Schichten bearbeiten und über „👤 Andere Person eintragen“ Leute eintragen/austragen
- Server-Einstellungen (⚙️ Server) für die Admins eines Servers: Name, **Link** (alte Links leiten automatisch weiter, Anmeldungen bleiben), Symbol, Startseite, **Passwörter ändern** (mit aktuellem Admin-Passwort). Der Haupt-Admin kann einen Server auf /admin **„🔒 Übergeben“** – danach kann er ihn dort nicht mehr ändern oder löschen; zurückgeben können nur die Admins des Servers. So lässt sich ein Server komplett übergeben, z. B. an eine Lehrkraft

## PDF-Export
Jede Liste hat oben den Knopf „📄 PDF“ (für alle sichtbar): erzeugt direkt im Browser ein helles A4-PDF im Stil eines Kontoauszugs – goldener Kopf mit Pixel-Titel und Listen-Symbol, Kennzahlen-Kästchen, Fortschrittsbalken aus Blöcken, dunkle Tabellenkopfzeile (wird auf jeder Seite wiederholt) und Streifenzeilen mit Kategorie-Symbolen. Mitmach-Listen und Schichten sind ein Zeitplan mit nummerierten Plätzen; freie Plätze sind Linien zum Hineinschreiben. Es wird nichts hochgeladen. Emojis in Namen und Texten lässt das PDF weg, weil die Schrift sie nicht kann (die Symbole sind Bilder). Die PDF-Bibliothek und die Schriften werden erst beim ersten Klick nachgeladen. Der Code steht in `pdf-export.js`.

**Einstellungen:** Beim Klick auf „📄 PDF“ öffnet sich ein Fenster: **Akzentfarbe** (9 Vorschläge oder eigene Farbe; färbt Kopf, Rahmen, Streifen und Linien) und optional eine **eigene Titel-Schrift**. Beides wird pro Gerät im Browser gemerkt.

**Schriften im PDF:** Zahlen und Tabellenkopf in *Minecraftia* (`vendor/fonts/Minecraftia.ttf`, © Andrew Tyler, CC BY-SA – siehe `vendor/fonts/Minecraftia-LICENSE.txt`; Quelle: http://www.andrewtyler.net). Fehlt sie, nimmt das PDF die mitgelieferte Pixelify Sans. Der Titel ist standardmäßig ebenfalls Minecraftia.

**Eigene Titel-Schrift (z. B. Minecraft Ten):** Schriften mit eingeschränkter Lizenz liegen bewusst **nicht in diesem Repo**. Wer eine nutzen möchte, lädt sich die `.ttf`/`.otf`-Datei selbst von der Quelle herunter und wählt sie im PDF-Fenster aus („Datei wählen …“). Die Datei bleibt im Browser des jeweiligen Geräts (nichts wird hochgeladen) und steckt nicht im PDF – der Titel wird als Bild gesetzt. Fehlen der Schrift Umlaute, werden sie zu AE/OE/UE. Beispiel *Minecraft Ten* von NubeFonts (kostenpflichtig bzw. „Free for Personal Use“ – die Lizenz bitte selbst prüfen): https://nubefontsofficial.blogspot.com/ · Shop: https://payhip.com/NubeFonts

Im PDF stecken außerdem: ein gedrehter **Stempel** mit dem Fortschritt (z. B. „65 % besetzt“), **Status-Pillen** sowie – wenn auf der letzten Seite noch Platz ist – ein **Notizen-Feld** mit gepunkteten Linien zum Ausdrucken.

## Design: Bunt oder Papier

Unter **👤 Mein Konto → 🎨 Design** (oder auf der Startseite unten: „🎨 Design“) kann jede Person für sich wählen:

- **🌈 Bunt** – das bisherige dunkle Design mit Farbverlauf (Standard).
- **📜 Papier** – hell, cremefarbenes Papier mit Pixel-Überschriften, wie die PDF-Exporte. Dazu gibt es eine **Akzentfarbe**, die auch für die PDF-Exporte gilt.

Die Auswahl wird nur auf dem jeweiligen Gerät gespeichert (`localStorage`: `theme`, `pdfAccent`). Technisch setzt ein kleines Skript im `<head>` das Attribut `data-theme="papier"` auf `<html>`, bevor etwas gemalt wird; das Papier-Design ist ein CSS-Block am Ende von `index.html`. Die Pixel-Schrift ist Minecraftia (CC BY-SA, siehe `vendor/fonts/Minecraftia-LICENSE.txt`).

## Updates ohne Cache leeren
Die App prüft beim Öffnen, beim Zurückkehren in die App und alle 10 Minuten, ob eine neuere `index.html` online ist, und lädt sich dann selbst neu (nicht, solange ein Fenster offen ist oder jemand tippt). Dafür muss bei **jeder Änderung an `index.html`** die Nummer `APP_BUILD` (oben im Skript) hochgezählt werden – sonst merken die Geräte nichts. Geräte mit einer Version von vor diesem Mechanismus brauchen einmalig ein Neuladen bzw. warten ca. 10 Minuten (Cache von GitHub Pages).

Passwörter stehen **nicht** im Code – nur als bcrypt-Hash in der Datenbank. Alle Rechte werden in der Datenbank geprüft.

## Einrichtung (neu)
1. Supabase-Projekt anlegen, im **SQL Editor** nacheinander `supabase/setup.sql`, `supabase/update-3-server.sql`, `supabase/update-4-server-emoji.sql`, `supabase/update-5-papierkorb.sql` , `supabase/update-6-geraete-sperren.sql` , `supabase/update-7-kategorien.sql` , `supabase/update-8-info-listen.sql` , `supabase/update-9-sichtbar-ab.sql` , `supabase/update-10-namen-unterlisten.sql` , `supabase/update-11-startseite.sql` , `supabase/update-12-server-uebergeben.sql` , `supabase/update-13-uebergabe-nur-haupt-admin.sql` , `supabase/update-14-link-aendern.sql` , `supabase/update-15-meine-seite.sql` , `supabase/update-16-schulplaner-login.sql` und `supabase/update-17-schulplaner-admins.sql` und `supabase/update-18-ohne-passwort-schulplaner-pro-server.sql` und `supabase/update-19-fuer-andere-eintragen.sql` und `supabase/update-20-mitmachen-fuer-andere.sql` und `supabase/update-21-schichten.sql` ausführen.
2. Passwörter des Haupt-Servers und das Haupt-Admin-Passwort setzen:
   ```sql
   update public.servers set
     user_pw_hash  = extensions.crypt('SCHUELER-PASSWORT', extensions.gen_salt('bf')),
     admin_pw_hash = extensions.crypt('ADMIN-PASSWORT',    extensions.gen_salt('bf'))
   where slug = '';
   update public.settings set pw_hash = extensions.crypt('HAUPT-ADMIN-PASSWORT', extensions.gen_salt('bf')) where role = 'super';
   ```
3. In `index.html` `SUPABASE_URL` und `SUPABASE_KEY` (Publishable Key) eintragen.
4. GitHub Pages aktivieren. `404.html` sorgt dafür, dass Links wie `/klasse7b` funktionieren.

## Quellen
Die Wortliste für die automatischen Kategorien (`kategorien.js`) stammt aus den
[Open Food Facts](https://world.openfoodfacts.org)-Taxonomien
([openfoodfacts-server](https://github.com/openfoodfacts/openfoodfacts-server), `taxonomies/food/categories.txt`
und `ingredients.txt`), © Open Food Facts Mitwirkende, Lizenz
[Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
Die eigene, handgepflegte Stichwortliste in `index.html` hat Vorrang; die Open-Food-Facts-Liste wird genutzt,
wenn sie nichts findet.

## Eingebundene Software
- `vendor/jspdf.umd.min.js`: [jsPDF](https://github.com/parallax/jsPDF) 2.5.2, MIT-Lizenz (`vendor/jspdf-LICENSE.txt`)
- `vendor/fonts/Caveat-SemiBold.ttf`: [Caveat](https://github.com/googlefonts/caveat) (Handschrift für die Namen in den Plätzen der Schicht-/Mitmach-PDFs, auf Latein verkleinert), SIL Open Font License 1.1, siehe `vendor/fonts/OFL-Caveat.txt`
- `vendor/fonts/PlusJakartaSans-*.ttf`: [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) (Text im PDF; passt zur Schrift des Logos; auf Latein verkleinert), SIL Open Font License 1.1, siehe `vendor/fonts/OFL-PlusJakartaSans.txt`
- `vendor/fonts/Minecraftia.ttf`: [Minecraftia](http://www.andrewtyler.net) von Andrew Tyler, Creative Commons Attribution Share Alike
- `vendor/fonts/PixelifySans-Bold.ttf`: [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans) (verkleinert), SIL Open Font License 1.1 (`vendor/fonts/OFL-PixelifySans.txt`)

- `icons.js`: eigenes Icon-Set (Linien-Icons, `currentColor`, wird in die Seite und ins PDF gezeichnet statt Emojis). Gespeichert werden Symbole von Listen/Servern/Tierlists als `i:name` (z. B. `i:croissant`); alte Emoji-Werte werden automatisch auf passende Icons abgebildet. Einzelne Icons stammen von [Lucide](https://lucide.dev) (ISC: croissant, donut, cheese, gamepad) und [Tabler Icons](https://tabler.io/icons) (MIT: bread, paw), Lizenztexte in `vendor/icons-LICENSE.txt`

## Lizenz
[PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) (siehe `LICENSE`):
Der Code ist öffentlich einsehbar und darf für **nicht-kommerzielle** Zwecke genutzt, verändert und weitergegeben
werden (z. B. privat, für Schulen, Vereine, gemeinnützige Zwecke) – für kommerzielle Nutzung ist eine Erlaubnis nötig.
Der Lizenztext (oder sein Link) und die Zeile „Required Notice“ müssen bei jeder Weitergabe mitgehen.
Ausnahmen: Die Wortliste in `kategorien.js` stammt von Open Food Facts und steht weiter unter der ODbL (siehe „Quellen“); die Dateien in `vendor/` haben ihre eigenen Lizenzen (siehe „Eingebundene Software“).

## Startbildschirm-Icon

`apple-touch-icon.png` (iPhone/iPad), `icon-192.png` / `icon-512.png` und `manifest.webmanifest` (Android/Chrome) enthalten das WerMachtWas-Logo (`logo.svg`, Entwurf aus dem Logo-Board). Wer die App schon auf dem Home-Bildschirm hat, muss das Icon einmal entfernen und neu hinzufügen (Safari → Teilen → „Zum Home-Bildschirm“), damit das neue Icon erscheint.

Beim ersten Öffnen fragt die App einmal, welches Design (Bunt/Papier) gewünscht ist (`localStorage`: `themeAsked`).
