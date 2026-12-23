# Auto-Updater Logik & Workflow

Diese Datei dient ausschließlich zur Dokumentation des automatischen Update-Prozesses über GitHub. Sie wird nicht von der App selbst gelesen, sondern dient KIs und Entwicklern als Anleitung.

## 1. Wie funktioniert der Auto-Updater?
Der Updater prüft bei jedem App-Start über die GitHub API, ob es ein neues Release im angegebenen Repository gibt.
- **Voraussetzung:** Das Repository muss auf "Public" (öffentlich) stehen, damit die App ohne Authentifizierung darauf zugreifen kann. (Alternativ: GitHub-Token implementieren, was für MVPs aber nicht empfohlen ist).
- **Ablauf:**
  1. App startet und holt sich die Info vom `latest` Release (`https://api.github.com/repos/OWNER/REPO/releases/latest`).
  2. Es wird die Version aus dem Release-Tag (z.B. `v1.0.1`) mit der aktuellen Version der App verglichen.
  3. Ist die Release-Version neuer, erscheint ein Modal-Dialog.
  4. Bestätigt der User, wird die an das Release angehängte `.apk` Datei heruntergeladen.
  5. Nach dem Download wird ein Android-Intent ausgelöst, um die APK zu installieren (benötigt `FLAG_ACTIVITY_NEW_TASK` und `FLAG_GRANT_READ_URI_PERMISSION`).

## 2. Wo liegt der Code? (Für andere Apps)
Wenn du diese Logik in einer anderen App verwenden willst, brauchst du folgende Datei:
- **Code-Pfad:** `apps/mobile/components/GithubUpdater.tsx`
Kopiere diese Komponente in dein neues Projekt und passe oben die Variablen `GITHUB_OWNER` und `GITHUB_REPO` an. Stelle außerdem sicher, dass die Expo-Pakete `expo-file-system`, `expo-intent-launcher`, `expo-constants` und `expo-device` installiert sind.
Außerdem muss in der `app.json` die Android-Berechtigung `REQUEST_INSTALL_PACKAGES` gesetzt sein.

## 3. Der Release-Workflow (Wie man Updates pusht)
1. Version in `apps/mobile/app.json` (`version` + `android.versionCode`) und `package.json` erhöhen, committen, pushen.
2. APK per EAS bauen (Expo-Konto `ansgarsl`, Profil `apk`, Ordner `apps/mobile`) – z. B. über den Expo-Connector
   oder `eas build -p android --profile apk`. Signaturschlüssel liegt bei Expo → Updates installieren sich ohne Neuinstallation.
3. `apps/mobile/release.json` mit `version`, `apkUrl` (Expo-Artefakt-Link) und `notes` aktualisieren, committen, pushen.
4. Fertig: Der Push von `release.json` auf `master` startet `.github/workflows/build-apk.yml`. Die Action prüft
   release.json = app.json, lädt die APK, legt Tag `v1.0.X` + Release an. Die App erkennt es beim nächsten Start.
   (Ein manuell gepushter Tag `v*` funktioniert auch. Gibt es das Release schon, passiert nichts.)
   ⚠️ Jede Änderung an release.json auf master veröffentlicht ein Update – vor echten Nutzern wieder auf manuelle Freigabe umstellen.

Hinweis: Expo-Artefakt-Links laufen nach ~30 Tagen ab – Tag also zeitnah nach dem Build pushen.
