# TubeNotes - Visuelle Video-Wissensdatenbank

![License](https://img.shields.io/github/license/orgofjs/tubenotes-desktop)
![Version](https://img.shields.io/github/v/release/orgofjs/tubenotes-desktop)
![Platform](https://img.shields.io/badge/platform-windows-blue)
![Platform](https://img.shields.io/badge/platform-macOS-lightgrey)
![Website](https://img.shields.io/badge/website-tubenotes-green?link=https%3A%2F%2Ftubenotesdesktop.github.io%2F)

<div align="center">

<table>
  <tr>
    <td width="33%">
      <img src="../public/pics/pic11.png" alt="Canvas-Modus - Unendliche Leinwand mit Formen und Markdown-Knoten" />
      <p align="center"><em>Videobibliothek</em></p>
    </td>
    <td width="33%">
      <img src="../public/pics/pic2.png" alt="Video-Notiz-Editor - Rich-Text-Bearbeitung mit Markdown-Unterstützung" />
      <p align="center"><em>Canvas-Modus - Visuelles Notieren</em></p>
    </td>
    <td width="33%">
      <img src="../public/pics/pic3.png" alt="Videobibliothek - Organisieren Sie Ihre YouTube-Notizen" />
      <p align="center"><em>Kanban-Aufgabenmodus</em></p>
    </td>
  </tr>
</table>

</div>

---

TubeNotes ist ein modernes visuelles Wissensmanagementsystem für YouTube-Videos. Machen Sie sich Videonotizen, visualisieren Sie Ihre Ideen auf einer unendlichen Leinwand, zeichnen Sie Formen, verwalten Sie Ihre Kanban-Aufgaben und fügen Sie Markdown-Notizen hinzu. Verfügbar als Desktop-Anwendung (Windows, macOS, Linux).

## Schnellstart

- Schritt 1: Gehen Sie zur [Releases](https://github.com/orgofjs/tubenotes-desktop/releases)-Seite.
- Schritt 2: Laden Sie die neueste Version herunter.
- Schritt 3: Installieren und mit dem Notieren beginnen!

### Hauptfunktionen

- Kanban-Aufgabenmodus
- Canvas-Modus
- YouTube-Videonotizen
- Organisationssystem
- Theme-Unterstützung
- Suche & Filterung
- Lokale Speicherung (Videonotizen in localStorage; Canvas, Kanban und Ordner in SQLite)

### Technologien

| Kategorie | Technologie |
|-----------|-------------|
| Framework | Next.js 16.5.3 (App Router, Turbopack) |
| Desktop | Electron 45.8.2 + electron-builder 26.18.0 |
| Datenbank | SQLite (better-sqlite3 13.2.0) |
| ORM | Prisma 6.19.3 (Schema-Definition) |
| Sprache | TypeScript 5 |
| Styling | Tailwind CSS 4 |
| Canvas | @xyflow/react 12.12.1 (React Flow) |
| Editor (Notizen) | Tiptap 3.35.3 (StarterKit, Link, Placeholder, CharacterCount) |
| Editor (Markdown) | CodeMirror 4.25.14 (@uiw/react-codemirror) |
| Animation | Framer Motion 12.43.0 |
| Icons | Lucide React 0.562.0 |
| Datum | date-fns 4.4.0 |

### Systemanforderungen

**Kompilierte Anwendung**
- Windows 10+ (64-Bit)
- macOS 10.13+
- Linux: Ubuntu 18.04+, Fedora 32+, Debian 10+
- RAM: 4 GB oder mehr empfohlen
- Festplatte: 300MB freier Speicherplatz

**Entwicklung**
- Node.js 22.12+
- npm 9.x+
- Git

### Installation

```bash
# Repository klonen
git clone https://github.com/orgofjs/tubenotes-desktop.git

# Abhängigkeiten installieren
npm install

# Entwicklung für Desktop
npm run electron-dev

# Build für Windows
npm run build-win

# Build für macOS
npm run build-mac

# Build für Linux
npm run build-linux
```

### Konfiguration

**Theme-Anpassung**

Bearbeiten Sie `app/globals.css`:

```css
:root[data-theme="cyberpunk-dark"] {
  --background: #0a0a0a;
  --accent-primary: #ff3366;
}
```

**Datenspeicherort**
- Windows: `%APPDATA%/tubenotes/tubenotes.db` (SQLite)
- macOS: `~/Library/Application Support/tubenotes/tubenotes.db`
- Linux: `~/.config/tubenotes/tubenotes.db`
- Videonotizen werden separat im `localStorage` der Anwendung gespeichert.
- Die SQLite-Datenbank enthält Canvas-Daten, Kanban-Aufgaben und Ordner.

### Lizenz

Apache 2.0 Lizenz - siehe [LICENSE](../LICENSE)-Datei.

---

<div align="center">
  <p>Erstellt von <a href="https://github.com/orgofjs">orgofjs</a></p>
  <p>
    <a href="https://github.com/orgofjs/tubenotes-desktop/stargazers">Stern geben</a> |
    <a href="https://github.com/orgofjs/tubenotes-desktop/issues">Fehler melden</a> |
    <a href="https://github.com/orgofjs/tubenotes-desktop/issues">Funktion anfragen</a>
  </p>
</div>
