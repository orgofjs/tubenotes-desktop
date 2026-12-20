# Changelog

All notable changes to TubeNotes will be documented in this file.

## [0.2.8] - 2026-12-20

- Improved desktop and mobile UI density and navigation hierarchy.
- Added a compact sidebar header and improved the search experience.
- Refined Kanban headers, empty states, task actions, and responsive layouts.
- Added shadcn UI primitives while preserving the existing theme system.
- Improved sidebar persistence and hydration behavior.

## [0.2.7] - 2026-02-22

- For developers: Tailwind CSS IntelliSense bugs have been fixed, 
- Bug fixes,
- Stability improvements implemented,
- New theme,
- File structure updated.

## [0.2.6] - 2026-02-19

- Reduced app sized.
- 
|  | Before | After | Improvement |
|---------|--------|-------|-------------|
| **.exe package** | 187 MB | **93 MB** | reduced ~50% |
| **.dmg package** | 238 MB | **96 MB** | reduced ~60% |
| **Installed app size** | 850 MB | **300 MB** | reduced ~65% |

## [0.2.5] - 2026-02-15

- Bug fixes.
- Tested on macOS.

## [0.2.4] - 2026-02-11

- Bug fixes and some improvements.

## [0.2.2] - 2026-02-07

### Major Features
- **Kanban Task View**
- **Settings Modal**
- **New Themes**

### Bug Fixes
- **Production Black Screen**
- **localStorage Security Error**
- **Windows Protocol Recognition**
- **Navigation State Loss**: Eliminated full page reloads during internal navigation
- **Sidebar Remount Issue**: Fixed sidebar component unmounting during view switches
- **Theme Reset Bug**: Added inline theme initialization script to prevent flash of default theme
- **Active Tab Highlight**: Fixed sidebar highlight not updating correctly on Kanban view

### Technical Improvements

### Dependencies & Configuration
- **PWA**: Completely disabled Service Worker
- **preload.js**: Exposed `navigation.goto()` API

### User Experience
- **Smooth Transitions**
- **Instant Navigation**

---

## [0.2.1] - 2026-01-26

###  Bug Fixes
- **Canvas Position Persistence**: Fixed markdown node position not being saved correctly when dragging
- **Node State Synchronization**: Implemented automatic ref synchronization for all node changes (drag, resize, etc.)
- **Data Mutation Prevention**: Removed direct data mutations in ShapeNode and CodeMirrorNode to prevent state corruption

###  Technical Improvements

###  Verified Features
- Canvas notes now persist correctly across:
  - Canvas switching
  - Application restart
  - Node drag operations
  - Node resize operations
  - Label/content editing

---

## [0.2.0] - 2026-01-25

###  New Features
- **Canvas Mode**: Infinite canvas with React Flow
- **Manual Save System**: Ctrl+S to save, preventing data loss
- **Shape Nodes**: Drag-to-create rectangles, circles, diamonds
- **Text Nodes**: Quick text note creation with click tool
- **Markdown Nodes**: CodeMirror-powered markdown editor nodes
- **Canvas Import/Export**: Save and load canvas as JSON files

###  Technical Stack
- React Flow 12.10.0 for canvas rendering
- SQLite database with better-sqlite3
- Electron 40.0.0 desktop application
- Next.js 16.1.3 with Turbopack
- TypeScript 5 strict mode


---

## [0.1.1] - 2026-01-20

---

## [0.1.0] - 2026-01-20

---

## Version Format

Versions follow Semantic Versioning (SemVer): `MAJOR.MINOR.PATCH`

- **MAJOR**: Breaking changes
- **MINOR**: New features, backward compatible
- **PATCH**: Bug fixes, backward compatible
