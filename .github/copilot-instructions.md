# TubeNotes - GitHub Copilot Instructions

## Project Overview
TubeNotes is a **Visual Video Knowledge Base** - an Electron + Next.js application for YouTube video note-taking with Canvas (infinite whiteboard) and Kanban features. It uses a unique architecture that combines static export Next.js with Electron's custom protocol system for offline-first functionality.

Read the repository-root `AGENTS.md` for maintained architecture and theme conventions, and `frontend-design.md` for the UI direction. This file supplements those guides; verify examples against the current implementation before reusing them.

### Current project invariants

- The main page switches between notes, canvas, and Kanban state; `/kanban` is a separate route. Do not turn canvas or note selection into URL routes.
- Electron stores canvases, Kanban tasks, and folders in SQLite through IPC; video notes use `lib/storage.ts` and `localStorage`. Browser development uses Next.js API routes for database-backed features.
- Packaged Electron serves the Next.js export from `out/` via the privileged `app://` protocol. Keep renderer navigation and IPC validation within the helpers and allowlists in `lib/electronSecurity.js`.
- The app supports cyberpunk, editorial, and smooth theme families. Use existing CSS variables and named Tailwind v4 utilities; new shadcn components must preserve theme switching and the app's visual identity.
- Add user-visible text to all four `locales/{en,tr,de,es}/common.json` files.

---

## 1. Code Style & Patterns

### TypeScript Patterns

#### Functional Components with Hooks
```typescript
// Standard pattern: Export default React.FC with typed props
export default function ComponentName({ prop1, prop2 }: ComponentProps) {
  const [state, setState] = useState<Type>(initialValue);
  const ref = useRef<Type>(null);
  
  // useCallback for callbacks passed to children
  const handleAction = useCallback((param: Type) => {
    // Implementation
  }, [dependencies]);
  
  return (/* JSX */);
}
```

#### Interface Definitions
```typescript
// Props interfaces: ComponentNameProps pattern
interface SidebarProps {
  folders: FolderType[];
  selectedFolderId: string;
  onFolderSelect: (folderId: string) => void;  // Event handlers: on[Action] pattern
  onAddFolder: (name: string, parentId: string | null) => void;
}

// Domain types in types/index.ts
export interface VideoNote {
  id: string;
  url: string;
  title: string;
  status: 'unwatched' | 'watching' | 'watched' | 'important';  // Union types for status
  createdAt: string;
  updatedAt: string;
}
```

#### Ref Patterns (CRITICAL for Canvas)
```typescript
// Latest Ref Pattern: Update refs in render body, not useEffect
const nodesRef = React.useRef(nodes);
const edgesRef = React.useRef(edges);
nodesRef.current = nodes;  // ✅ Update during render
edgesRef.current = edges;

// Props in refs to avoid stale closures
const onSaveRef = React.useRef(onSave);
onSaveRef.current = onSave;  // ✅ Always has latest callback
```

### Component Structure

#### File Organization
```
components/
  ComponentName.tsx  // PascalCase for component files
lib/
  helperName.ts      // camelCase for utility files
app/
  page.tsx           // Next.js App Router convention
  layout.tsx
types/
  index.ts           // Centralized type definitions
```

#### Export Pattern
```typescript
// Default exports for components
export default function Component() { }

// Named exports for utilities/types
export const helperFunction = () => { };
export interface DataType { }
```

### CSS & Styling Approach

#### CSS Variables for Theming
```css
/* globals.css: Theme-based CSS variables */
:root[data-theme="cyberpunk-dark"] {
  --background: #0a0a0a;
  --foreground: #ffffff;
  --accent-primary: #ff3366;
  --accent-secondary: #00ff88;
  --border: #333333;
  --shadow-brutal: 4px 4px 0px var(--accent-primary);
}
```

#### Tailwind Utility Classes
```tsx
// Mix of Tailwind utilities + CSS variables
<div className="
  flex items-center gap-4 px-6 py-3
  bg-surface
  border-2 border-border-color
  hover:bg-surface-hover
  transition-all duration-200
">
```

#### Brutalist Design System
```tsx
// "Brutal" shadows and borders are core to the design
<button className="
  px-6 py-3
  bg-accent-primary
  theme-border                    /* 3px solid border */
  border-brutal
  hover:brightness-110
">
```

Tailwind v4 tokens are defined in `app/globals.css` under `@theme inline`. Prefer named utilities such as `bg-surface`, `text-foreground`, and `border-border-color`; use the project's theme-aware classes (`theme-border`, `theme-card`, `border-brutal`) rather than hard-coded arbitrary values. See `AGENTS.md` for supported token mappings and editor configuration.

### File Naming Conventions
- Components: `PascalCase.tsx` (e.g., `MainLayout.tsx`, `VideoCard.tsx`)
- Utilities: `camelCase.ts` (e.g., `storage.ts`, `youtube.ts`, `electronAPI.ts`)
- Types: `index.ts` (centralized in `types/`)
- Next.js routes: `page.tsx`, `layout.tsx` (convention)
- Main process: `main.js`, `preload.js` (Electron requires .js)

### Import/Export Patterns

#### Path Aliases
```typescript
// tsconfig.json: "@/*" = project root
import { VideoNote } from '@/types';
import { storage } from '@/lib/storage';
import Dashboard from '@/components/Dashboard';
```

#### Import Order (Implicit Convention)
```typescript
// 1. React/Next.js
import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

// 2. Third-party libraries
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';

// 3. Project components
import Dashboard from '@/components/Dashboard';
import ErrorMessage from '@/components/ErrorMessage';

// 4. Utilities/types
import { storage } from '@/lib/storage';
import { VideoNote } from '@/types';

// 5. Assets/icons
import { Plus, Search, Folder } from 'lucide-react';
```

---

## 2. Architecture

### Electron Architecture

#### Main Process (main.js)
```javascript
// THREE CRITICAL COMPONENTS:

// 1. Protocol registration (BEFORE app.whenReady)
if (!isDev) {
  protocol.registerSchemesAsPrivileged([{
    scheme: 'app',
    privileges: { 
      standard: true, 
      secure: true, 
      supportFetchAPI: true 
    }
  }]);
}

// 2. BrowserWindow configuration
webPreferences: {
  nodeIntegration: false,      // ✅ Security: No Node in renderer
  contextIsolation: true,       // ✅ Security: Isolated contexts
  sandbox: true,                // Keep the renderer sandboxed; SQLite runs in main
  webSecurity: !isDev,          // Disabled in dev for hot reload
  preload: path.join(__dirname, 'preload.js'),
}

Keep renderer navigation on the trusted `app://` origin in production and `http://localhost:3000` in development. Open only HTTP(S) external links with `shell.openExternal`; deny renderer-created windows and validate IPC navigation against known routes. The privileged protocol handler must also reject resolved paths outside `process.resourcesPath/out`.

// 3. IPC Handlers for the local database facade
ipcMain.handle('canvas:getAll', async () => {
  return await prisma.canvas.findMany();
});
```

#### Preload Script (preload.js)
```javascript
// IPC Bridge: Exposes safe APIs to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  canvas: {
    getAll: () => ipcRenderer.invoke('canvas:getAll'),
    getById: (id) => ipcRenderer.invoke('canvas:getById', id),
    create: (data) => ipcRenderer.invoke('canvas:create', data),
    update: (id, data) => ipcRenderer.invoke('canvas:update', id, data),
    delete: (id) => ipcRenderer.invoke('canvas:delete', id),
  },
  navigation: {
    goto: (path) => ipcRenderer.invoke('navigation:goto', path),
  },
  isElectron: true,  // Feature detection
});
```

#### Custom app:// Protocol
```javascript
// Registered BEFORE app.whenReady (in global scope)
protocol.registerSchemesAsPrivileged([{ scheme: 'app', ... }]);

// Handler registered INSIDE app.whenReady
app.whenReady().then(() => {
  protocol.registerFileProtocol('app', (request, callback) => {
    let requestedUrl = request.url.replace('app://', '').replace(/^\.\//, '');
    const outDir = path.join(process.resourcesPath, 'out');
    const filePath = path.join(outDir, requestedUrl);
    // Resolve the path and reject it unless it remains inside outDir.
    callback({ path: filePath });
  });
});

// Usage: Load static HTML from Next.js export
mainWindow.loadURL('app://./index.html');
```

**Why custom protocol?**
- Enables `localStorage` access (file:// protocol blocks it)
- Provides secure cross-origin resource loading
- Allows Next.js static export to work offline

The protocol handler must validate that every resolved asset path stays within `outDir`; never trust a requested URL or rely on `path.join` alone to prevent traversal.

### Next.js Static Export Configuration

#### next.config.ts
```typescript
const nextConfig: NextConfig = {
  output: 'export',              // ✅ Static export (no server)
  distDir: 'out',                // Output to /out directory
  trailingSlash: true,           // ✅ Required by the app:// static route mapping
  images: { unoptimized: true }, // ✅ REQUIRED for static export
  typescript: {
    ignoreBuildErrors: true,     // Skip API route errors (not used in Electron)
  },
};
```

**Key Implications:**
- The packaged Electron app has no Next.js API server at runtime; database-backed UI must use the exposed IPC API.
- Next.js API routes remain available when running the web development server.
- No dynamic server-side rendering
- All routes become static HTML files (`/kanban/index.html`)
- Canvas and other in-page view changes use events/state, not `router.push()`.

### View Mode System (NOT URL-based Navigation)

#### State-based View Switching
```typescript
// app/page.tsx: Single page, multiple views
const [viewMode, setViewMode] = useState<'notes' | 'canvas' | 'kanban'>('notes');

// AVOID: DO NOT use router.push for view changes
// ❌ router.push('/canvas');  // Creates new page load

// CORRECT: Event-driven state change
window.dispatchEvent(new CustomEvent('selectCanvas', { detail: { canvasId } }));
```

#### Why Event-Driven?
```typescript
// app/page.tsx: Event listeners manage view state
useEffect(() => {
  const handleSelectCanvas = (e: CustomEvent) => {
    setViewMode('canvas');
    setSelectedCanvasId(e.detail.canvasId);
  };
  
  window.addEventListener('selectCanvas', handleSelectCanvas as EventListener);
  return () => window.removeEventListener('selectCanvas', handleSelectCanvas as EventListener);
}, []);
```

**Benefits:**
1. No page reloads (preserves state)
2. Works with static export (no dynamic routes)
3. Sidebar can trigger view changes without coupling
4. Animated transitions via `<AnimatePresence>`

### State Management

#### localStorage for Persistence
```typescript
// lib/storage.ts: Centralized localStorage wrapper
const DATA_KEY = 'tubenotes_data';

export const storage = {
  getData: (): AppData => {
    const data = localStorage.getItem(DATA_KEY);
    return data ? JSON.parse(data) : defaultData;
  },
  
  saveData: (data: AppData): void => {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  },
  
  addNote: (note: Omit<VideoNote, 'id' | 'createdAt' | 'updatedAt'>): VideoNote => {
    const data = storage.getData();
    const newNote = { ...note, id: Date.now().toString(), ... };
    data.notes.push(newNote);
    storage.saveData(data);
    return newNote;
  },
};
```

**State Persistence Keys:**
- `tubenotes_data` - Legacy localStorage payload; active video-note persistence uses this wrapper
- Canvas, Kanban tasks, and folders - SQLite in the Electron main process via IPC
- `tubenotes_theme` - Current theme selection
- `sidebarCollapsed` - Sidebar collapsed state
- `sidebarActiveSelection` - Current sidebar selection

#### React State Patterns
```typescript
// Parent state (app/page.tsx)
const [notes, setNotes] = useState<VideoNote[]>([]);
const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
const [viewMode, setViewMode] = useState<'notes' | 'canvas' | 'kanban'>('notes');

// Prop drilling with event handlers
<Dashboard
  notes={notes}
  onNoteClick={(id) => setSelectedNoteId(id)}  // Callback pattern
  onStatusChange={handleStatusChange}
/>
```

### Database: SQLite with better-sqlite3

#### Direct SQL (NOT Prisma Runtime)
```javascript
// main.js: better-sqlite3 for synchronous operations
const Database = require('better-sqlite3');
const db = new Database(dbPath);

// Direct SQL execution (production)
db.exec(`
  CREATE TABLE IF NOT EXISTS Canvas (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    data TEXT DEFAULT '{}',
    createdAt TEXT DEFAULT (datetime('now'))
  );
`);

// main.js exposes a Prisma-like facade backed by better-sqlite3; it is not Prisma Client.
ipcMain.handle('canvas:getAll', async () => {
  return await prisma.canvas.findMany({
    orderBy: { updatedAt: 'desc' },
  });
});
```

**Why better-sqlite3?**
- Synchronous operations (no async overhead for Electron)
- Native performance (C++ bindings)
- The main process executes SQL directly through better-sqlite3
- better-sqlite3 13 uses N-API; keep its native `.node` binaries in `asarUnpack` and run `npm run electron-rebuild` when verifying Electron packaging
- `prisma/schema.prisma` is not the production query runtime; keep its models aligned with the SQL table setup in `main.js`

#### Database Location
```javascript
// User's AppData directory (persistent across updates)
const userDataPath = app.getPath('userData');
const dbPath = path.join(userDataPath, 'tubenotes.db');

// Windows: C:\Users\<user>\AppData\Roaming\tubenotes\tubenotes.db
// macOS: ~/Library/Application Support/tubenotes/tubenotes.db
// Linux: ~/.config/tubenotes/tubenotes.db
```

### Key Components

#### MainLayout (Navigation Controller)
```typescript
// components/MainLayout.tsx: Manages cross-page navigation
const handleCanvasSelect = (canvasId: string) => {
  const currentPath = window.location.pathname;
  
  // Check if already on main page
  if (currentPath !== '/' && currentPath !== '/index.html') {
    // Navigate to main page first
    if (window.electronAPI?.navigation) {
      window.electronAPI.navigation.goto('/');  // IPC navigation
    } else {
      router.push('/');  // Fallback for dev
    }
    return;
  }
  
  // Already on main page - dispatch event
  window.dispatchEvent(new CustomEvent('selectCanvas', { detail: { canvasId } }));
};
```

#### Sidebar (Event Dispatcher)
```typescript
// components/Sidebar.tsx: Fires events, doesn't navigate directly
const handleCanvasClick = (canvasId: string) => {
  setSelectedCanvasId(canvasId);
  setActiveSelection({ type: 'canvas', id: canvasId });
  
  // Persist selection to localStorage
  localStorage.setItem('sidebarActiveSelection', JSON.stringify({ 
    type: 'canvas', 
    id: canvasId 
  }));
  
  // Dispatch event (MainLayout handles navigation)
  if (onCanvasSelect) {
    onCanvasSelect(canvasId);
  }
};
```

#### CanvasView (React Flow Integration)
```typescript
// components/CanvasView.tsx: Infinite canvas with custom nodes
const nodeTypes: NodeTypes = {
  shape: ShapeNode,      // Draggable rectangles
  markdown: CodeMirrorNode,  // CodeMirror markdown editor
  text: TextNode,        // Simple text nodes
};

// Ref-based data access (avoid stale closures)
const nodesRef = React.useRef(nodes);
nodesRef.current = nodes;

// Expose methods via forwardRef
React.useImperativeHandle(canvasRef, () => ({
  getCurrentData: () => ({ 
    nodes: nodesRef.current, 
    edges: edgesRef.current 
  }),
  addMarkdownNode: () => { /* ... */ },
  exportCanvas: () => { /* ... */ },
}));
```

---

## 3. Build & Development Commands

### Development Mode
```bash
# Start Next.js dev server + Electron
npm run electron-dev
# = concurrently "npm run dev" "wait-on http://localhost:3000 && cross-env NODE_ENV=development electron ."

# What happens:
# 1. Next.js dev server starts on localhost:3000
# 2. wait-on waits for server to be ready
# 3. Electron loads http://localhost:3000 (dev mode)
```

### Production Build
```bash
# Build Next.js static export + package Electron app
npm run build-win    # Windows NSIS installer
npm run build-mac    # macOS DMG
npm run build-linux  # Linux AppImage/DEB/RPM

# Steps:
# 1. next build -> out/ directory (static HTML/CSS/JS)
# 2. electron-builder packages out/ and the Electron main/preload scripts plus required helpers
# 3. Creates installer in dist/ directory
```

### Database Commands
```bash
npm run prisma:generate  # Generate Prisma artifacts after schema changes
npm run prisma:migrate   # Apply Prisma migrations in development
```

### Build Configuration (package.json)
```json
{
  "build": {
    "appId": "com.tubenotes.app",
    "files": ["main.js", "lib/electronSecurity.js", "preload.js", "public/**/*", "package.json"],
    "extraResources": [
      { "from": "out", "to": "out", "filter": ["**/*"] }
    ]
  }
}
```

`out/` is packaged as an `extraResource` and resolved from `process.resourcesPath`; `better-sqlite3` native binaries are unpacked from ASAR. Main-process helpers such as `lib/electronSecurity.js` must also be listed in `build.files`.

### Validation Commands
```bash
npm run dev                                      # Next.js development server
npm run electron-dev                             # Next.js + Electron development
npx eslint                                       # Lint the repository
npx eslint components/CanvasView.tsx             # Lint one file
npm test                                         # Run all Node.js tests
node --test --test-name-pattern="navigation only maps" test/electronSecurity.test.js # Run one named test
npx tsc --noEmit                                 # Type-check (build ignores TypeScript errors)
npm run build                                    # Next.js static export
npm run electron-rebuild                         # Rebuild better-sqlite3 for Electron
npm run build-win                                # Build the Windows installer
```

The security-boundary tests use Node.js's built-in test runner in `test/`. The Next.js config also sets `typescript.ignoreBuildErrors`; CI runs `npx tsc --noEmit` separately.

---

## 4. Critical Project Conventions

### Custom app:// Protocol Registration

#### ⚠️ CRITICAL: Registration Timing
```javascript
// ❌ WRONG: Registering inside app.whenReady
app.whenReady().then(() => {
  protocol.registerSchemesAsPrivileged([...]); // ❌ TOO LATE!
});

// ✅ CORRECT: Register in global scope BEFORE app.whenReady
if (!isDev) {
  protocol.registerSchemesAsPrivileged([{
    scheme: 'app',
    privileges: { standard: true, secure: true, supportFetchAPI: true }
  }]);
}

app.whenReady().then(() => {
  // NOW register the file handler
  protocol.registerFileProtocol('app', ...);
});
```

**Why this matters:**
- `registerSchemesAsPrivileged` MUST be called before `app.ready` event
- Calling it inside `whenReady` causes `localStorage` to fail silently
- Symptoms: "Cannot read localStorage" errors, blank data

### NO URL Navigation for Internal Views

#### ❌ ANTI-PATTERN: URL-based navigation
```typescript
// DON'T DO THIS:
router.push('/canvas');  // ❌ Triggers page reload, breaks state
router.push(`/note/${noteId}`);  // ❌ Not a static route
```

#### ✅ CORRECT: Event-driven state changes
```typescript
// Sidebar.tsx: Dispatch event
window.dispatchEvent(new CustomEvent('selectCanvas', { 
  detail: { canvasId } 
}));

// app/page.tsx: Listen for event
useEffect(() => {
  const handleSelectCanvas = (e: CustomEvent) => {
    setViewMode('canvas');
    setSelectedCanvasId(e.detail.canvasId);
  };
  window.addEventListener('selectCanvas', handleSelectCanvas as EventListener);
}, []);
```

**Exception:** Cross-page navigation (e.g., `/` → `/kanban`)
```typescript
// MainLayout.tsx: Use IPC for production, router for dev
if (window.electronAPI?.navigation) {
  window.electronAPI.navigation.goto('/kanban');  // Production: IPC
} else {
  router.push('/kanban');  // Dev: Next.js router
}
```

### Theme Initialization (Prevent FOUC)

#### Inline Script in layout.tsx
```tsx
// app/layout.tsx: MUST be in <head> with dangerouslySetInnerHTML
<head>
  <script
    dangerouslySetInnerHTML={{
      __html: `
        (function() {
          try {
            const theme = localStorage.getItem('tubenotes_theme') || 'cyberpunk-dark';
            document.documentElement.setAttribute('data-theme', theme);
          } catch (e) {
            document.documentElement.setAttribute('data-theme', 'cyberpunk-dark');
          }
        })();
      `,
    }}
  />
</head>
```

**Why inline script?**
- Executes BEFORE React hydration
- Prevents "Flash of Unstyled Content" (FOUC)
- Alternative (useEffect) would flash default theme first

### localStorage State Persistence

#### Persistent Keys
```typescript
// Sidebar active selection
localStorage.setItem('sidebarActiveSelection', JSON.stringify({
  type: 'canvas',
  id: canvasId
}));

// Sidebar collapsed state
localStorage.setItem('sidebarCollapsed', 'true');

// Theme preference
localStorage.setItem('tubenotes_theme', 'cyberpunk-dark');
```

#### Loading Persisted State
```typescript
const [activeSelection, setActiveSelection] = useState<SelectionType | null>(() => {
  // Load from localStorage on mount (SSR-safe)
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('sidebarActiveSelection');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return defaultValue;
      }
    }
  }
  return defaultValue;
});
```

### IPC Navigation Pattern

#### Check Current Path to Avoid Redundant Navigation
```typescript
// MainLayout.tsx: Always check window.location.pathname first
const handleFolderSelect = (folderId: string) => {
  const currentPath = window.location.pathname;
  
  // Only navigate if NOT already on main page
  if (currentPath !== '/' && currentPath !== '/index.html') {
    if (window.electronAPI?.navigation) {
      window.electronAPI.navigation.goto('/');
    }
    return;  // Event will be dispatched after navigation completes
  }
  
  // Already on main page - dispatch immediately
  window.dispatchEvent(new CustomEvent('selectFolder', { detail: { folderId } }));
};
```

**Why check path?**
- Avoids unnecessary page reloads
- Preserves component state
- Improves performance

### i18next Internationalization

#### Translation Hook Usage
```typescript
import { useTranslation } from 'react-i18next';

export default function Component() {
  const { t } = useTranslation('common');  // 'common' namespace
  
  return (
    <h1>{t('videoLibrary')}</h1>
    <button>{t('addVideo')}</button>
  );
}
```

#### Translation Files Structure
```
locales/
  en/common.json  - English translations
  tr/common.json  - Turkish translations
  de/common.json  - German translations
  es/common.json  - Spanish translations
```

#### Translation Key Conventions
```json
{
  "videoLibrary": "VIDEO LIBRARY",     // Uppercase for display text
  "addVideo": "ADD VIDEO",
  "failedToLoadData": "Failed to load data. Please refresh.",
  "confirmDeleteNote": "Are you sure you want to delete this note?"
}
```

---

## 5. Integration Points

### YouTube API Integration (lib/youtube.ts)
```typescript
export async function fetchYouTubeMetadata(url: string): Promise<YouTubeMetadata | null> {
  try {
    // Extract video ID from URL
    const videoId = extractVideoId(url);
    
    // Use oEmbed API (no API key required)
    const response = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
    );
    
    const data = await response.json();
    return {
      title: data.title,
      thumbnailUrl: data.thumbnail_url,
      channelName: data.author_name,
    };
  } catch (error) {
    console.error('Failed to fetch YouTube metadata:', error);
    return null;
  }
}
```

### SQLite Database Operations (lib/db.ts)
```typescript
// lib/db.ts uses Prisma for Next.js API/server paths.
// The packaged Electron app instead executes SQL through the facade in main.js.
```

`prisma/schema.prisma` documents/generates the Prisma API schema; it is not the packaged Electron database runtime.

### File System Operations (lib/fileSystem.ts)
```typescript
// Export/Import functionality
export function exportCanvasToFile(canvasData: any, fileName: string) {
  const blob = new Blob([JSON.stringify(canvasData, null, 2)], {
    type: 'application/json',
  });
  
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
```

### React Flow Canvas Integration
```typescript
// components/CanvasView.tsx
import { ReactFlow, Controls, Background, useNodesState, useEdgesState } from '@xyflow/react';

const nodeTypes: NodeTypes = {
  shape: ShapeNode,
  markdown: CodeMirrorNode,
  text: TextNode,
};

<ReactFlow
  nodes={nodes}
  edges={edges}
  onNodesChange={onNodesChange}
  onEdgesChange={onEdgesChange}
  nodeTypes={nodeTypes}
  connectionMode={ConnectionMode.Loose}
>
  <Background variant={BackgroundVariant.Dots} />
  <Controls />
</ReactFlow>
```

### Tiptap Rich Text Editor
```typescript
// components/Editor.tsx
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';

const editor = useEditor({
  extensions: [
    StarterKit,
    Placeholder.configure({
      placeholder: 'Start typing... Use / for commands',
    }),
    Link.configure({ openOnClick: false }),
  ],
  content: initialContent,
  onUpdate: ({ editor }) => {
    onChange(editor.getHTML());
  },
});
```

### CodeMirror Markdown Editor
```typescript
// components/CodeMirrorNode.tsx
import CodeMirror from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { oneDark } from '@codemirror/theme-one-dark';

<CodeMirror
  value={value}
  onChange={(val) => setValue(val)}
  extensions={[markdown()]}
  theme={oneDark}
  basicSetup={{
    lineNumbers: true,
    foldGutter: true,
  }}
/>
```

---

## 6. Security & Sensitive Areas

### ⚠️ Protocol Registration Timing (CRITICAL)

#### The Problem
If `protocol.registerSchemesAsPrivileged` is called inside `app.whenReady`, localStorage will fail silently:
```javascript
// ❌ THIS BREAKS localStorage:
app.whenReady().then(() => {
  protocol.registerSchemesAsPrivileged([...]);  // TOO LATE!
});
```

#### The Solution
```javascript
// ✅ CORRECT: Global scope, BEFORE app.whenReady
if (!isDev) {
  protocol.registerSchemesAsPrivileged([{
    scheme: 'app',
    privileges: {
      standard: true,      // Standard web APIs
      secure: true,        // HTTPS-like security
      supportFetchAPI: true,  // Enable fetch()
      corsEnabled: false,  // Disable CORS checks
    }
  }]);
}

// THEN inside app.whenReady:
app.whenReady().then(() => {
  protocol.registerFileProtocol('app', (request, callback) => {
    // File resolution logic
  });
});
```

**Debugging Tips:**
- If localStorage is empty/failing, check protocol registration
- Check Electron DevTools console for "Privileged scheme must be registered before ready" error
- Verify `app://` URLs load correctly (not blank)

### webSecurity Configuration

#### Development vs Production
```javascript
webPreferences: {
  webSecurity: !isDev,  // Disabled in dev ONLY
}
```

**Why disable in dev?**
- Hot reload requires cross-origin requests to webpack dev server
- Production MUST have `webSecurity: true` for security

**Security Checklist:**
- ✅ `webSecurity: true` in production build
- ✅ `nodeIntegration: false` (never enable)
- ✅ `contextIsolation: true` (always)
- ✅ Preload script uses `contextBridge.exposeInMainWorld`

### localStorage Access Requirements

#### Why Custom Protocol Needed
```javascript
// file:// protocol (default static export):
localStorage.setItem('key', 'value');  // ❌ BLOCKED by browser security

// app:// protocol (custom privileged):
localStorage.setItem('key', 'value');  // ✅ WORKS (registered as privileged)
```

**Alternative (if localStorage fails):**
- Fallback to Electron Store (npm package)
- Use IPC to store data in main process
- Write to JSON file in userData directory

### Electron IPC Security

#### Safe API Exposure Pattern
```javascript
// preload.js: Only expose specific, validated APIs
contextBridge.exposeInMainWorld('electronAPI', {
  // ✅ Safe: Controlled API surface
  canvas: {
    getAll: () => ipcRenderer.invoke('canvas:getAll'),
    getById: (id) => ipcRenderer.invoke('canvas:getById', id),
  },
  
  // ❌ NEVER DO THIS:
  // nodeRequire: require,  // Exposes entire Node.js!
  // executeCode: (code) => eval(code),  // RCE vulnerability!
});
```

#### Main Process Validation
```javascript
ipcMain.handle('canvas:update', async (event, id, updates) => {
  // ✅ Validate inputs
  if (typeof id !== 'string' || !id) {
    throw new Error('Invalid canvas ID');
  }
  
  if (updates.data === '' || updates.data === '{}') {
    throw new Error('Cannot save empty canvas data');
  }
  
  // Proceed with update
  return await prisma.canvas.update({ where: { id }, data: updates });
});
```

### Known Vulnerabilities

#### Empty Canvas Data Bug (FIXED)
```typescript
// PROBLEM: React state could become empty during rapid updates
// SOLUTION: Validate data before saving

// lib/db.ts
export async function updateCanvas(id: string, data: { name?: string; data?: string }) {
  // ✅ Prevent empty data
  if (data.data !== undefined) {
    if (data.data === '' || data.data === '{}' || data.data === '{"nodes":[],"edges":[]}') {
      console.warn('[DB] Preventing empty data save');
      throw new Error('Cannot save empty canvas data');
    }
  }
  
  return await prisma.canvas.update({ where: { id }, data });
}
```

#### Stale Closure in Canvas Save (FIXED)
```typescript
// PROBLEM: useCallback captured stale state
const handleSave = useCallback(() => {
  saveCanvas(nodes, edges);  // ❌ nodes/edges from closure time
}, []);

// SOLUTION: Use refs for latest values
const nodesRef = React.useRef(nodes);
nodesRef.current = nodes;  // Always latest

const handleSave = useCallback(() => {
  saveCanvas(nodesRef.current, edgesRef.current);  // ✅ Latest values
}, []);
```

---

## 7. Common Pitfalls & Solutions

### Pitfall 1: URL Navigation Breaking State
```typescript
// ❌ WRONG: Using Next.js router for view changes
router.push('/canvas');  // Triggers full page reload

// ✅ CORRECT: Event-driven state management
window.dispatchEvent(new CustomEvent('selectCanvas', { detail: { canvasId } }));
```

### Pitfall 2: Protocol Registration After app.ready
```javascript
// ❌ WRONG: Too late for privileged schemes
app.whenReady().then(() => {
  protocol.registerSchemesAsPrivileged([...]);
});

// ✅ CORRECT: Before app.whenReady
protocol.registerSchemesAsPrivileged([...]);
app.whenReady().then(() => { /* ... */ });
```

### Pitfall 3: localStorage Not Working in Production
```javascript
// CAUSE: Protocol not registered as privileged
// FIX: Verify protocol registration timing (see above)

// DEBUG:
console.log('Current URL protocol:', window.location.protocol);
// Should be: "app:"

// TEST localStorage:
try {
  localStorage.setItem('test', 'value');
  console.log('localStorage works:', localStorage.getItem('test'));
} catch (e) {
  console.error('localStorage failed:', e);
}
```

### Pitfall 4: Stale State in Callbacks
```typescript
// ❌ PROBLEM: Captured old state
const handleSave = useCallback(() => {
  console.log(nodes.length);  // Always logs initial count
}, []);

// ✅ SOLUTION: Use refs
const nodesRef = React.useRef(nodes);
nodesRef.current = nodes;

const handleSave = useCallback(() => {
  console.log(nodesRef.current.length);  // Always current
}, []);
```

### Pitfall 5: Empty Canvas After Save
```typescript
// CAUSE: Saving empty state during rapid updates
// FIX: Validate before saving

if (!flowData || flowData === '{}' || flowData === '{"nodes":[],"edges":[]}') {
  console.warn('Skipping empty canvas save');
  return;
}
```

---

## 8. Development Workflow

### Adding a New Feature

#### 1. Define Types
```typescript
// types/index.ts
export interface NewFeature {
  id: string;
  name: string;
  data: any;
}
```

#### 2. Add Database Schema (if needed)
```prisma
// prisma/schema.prisma
model NewFeature {
  id        String   @id @default(uuid())
  name      String
  data      String   @default("{}")
  createdAt DateTime @default(now())
}
```

#### 3. Run Prisma Generation
```bash
npm run prisma:generate
npm run prisma:migrate
```

#### 4. Add IPC Handlers
```javascript
// main.js
ipcMain.handle('newfeature:getAll', async () => {
  return await prisma.newFeature.findMany();
});
```

#### 5. Expose in Preload
```javascript
// preload.js
contextBridge.exposeInMainWorld('electronAPI', {
  newFeature: {
    getAll: () => ipcRenderer.invoke('newfeature:getAll'),
  },
});
```

#### 6. Create API Wrapper
```typescript
// lib/electronAPI.ts
export const newFeatureAPI = {
  async getAll() {
    if (isElectron) {
      return window.electronAPI!.newFeature.getAll();
    } else {
      const response = await fetch('/api/newfeature');
      return response.json();
    }
  },
};
```

#### 7. Add Translations
```json
// locales/en/common.json
{
  "newFeature": "NEW FEATURE",
  "addNewFeature": "ADD NEW FEATURE"
}
```

#### 8. Create Component
```typescript
// components/NewFeature.tsx
export default function NewFeature() {
  const { t } = useTranslation('common');
  const [data, setData] = useState([]);
  
  useEffect(() => {
    loadData();
  }, []);
  
  const loadData = async () => {
    const result = await newFeatureAPI.getAll();
    setData(result);
  };
  
  return <div>{t('newFeature')}</div>;
}
```

---

## 9. Testing Checklist

### Before Committing
- [ ] `npm test` passes
- [ ] TypeScript compiles without errors (`tsc --noEmit`)
- [ ] All translations have keys in all languages (en, tr, de, es)
- [ ] localStorage access works in production build
- [ ] Protocol registration is BEFORE `app.whenReady`
- [ ] No URL-based navigation for internal views
- [ ] Event listeners have cleanup in useEffect return
- [ ] Refs are updated in render body, not useEffect

### Before Building
- [ ] `npm run build` succeeds
- [ ] Next.js static export generates in `out/`
- [ ] `main.js` and `preload.js` have no syntax errors

### Production Build Testing
- [ ] Test on Windows: `npm run build-win`
- [ ] Test on macOS: `npm run build-mac`
- [ ] Test on Linux: `npm run build-linux`
- [ ] Verify localStorage persistence across restarts
- [ ] Test all IPC handlers (canvas, folders, kanban)
- [ ] Verify custom protocol loads correctly (`app://./index.html`)

---

## 10. Debugging Tips

### Check Protocol Registration
```javascript
// In renderer process (DevTools):
console.log('Protocol:', window.location.protocol);  // Should be "app:"
console.log('Has Electron API:', !!window.electronAPI);  // Should be true
```

### Verify localStorage Access
```javascript
// In renderer process:
try {
  localStorage.setItem('test', 'value');
  console.log('✅ localStorage works');
} catch (e) {
  console.error('❌ localStorage failed:', e);
  // Likely protocol registration issue
}
```

### Debug IPC Communication
```javascript
// main.js: Log all IPC calls
ipcMain.handle('canvas:update', async (event, id, updates) => {
  console.log('[IPC] canvas:update called:', { id, updates });
  // ... handler logic
});

// preload.js: Log API calls
contextBridge.exposeInMainWorld('electronAPI', {
  canvas: {
    update: (id, data) => {
      console.log('[Preload] canvas.update:', { id, data });
      return ipcRenderer.invoke('canvas:update', id, data);
    },
  },
});
```

### Inspect State Changes
```typescript
// app/page.tsx: Log view mode changes
useEffect(() => {
  console.log('[ViewMode] Changed to:', viewMode);
}, [viewMode]);

// components/Sidebar.tsx: Log selection changes
useEffect(() => {
  console.log('[Sidebar] Active selection:', activeSelection);
}, [activeSelection]);
```

### Check Database Queries
```javascript
// lib/db.ts: Enable Prisma query logging
export const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],  // Verbose logging
});
```

---

## 11. Additional Resources

### Key Files Reference
- **main.js** - Electron main process, IPC handlers, database setup
- **preload.js** - IPC bridge, exposes safe APIs to renderer
- **app/page.tsx** - Main view controller, event-driven navigation
- **components/MainLayout.tsx** - Cross-page navigation manager
- **components/Sidebar.tsx** - Event dispatcher, state persistence
- **lib/electronAPI.ts** - API wrappers for Electron/web compatibility
- **lib/db.ts** - Prisma helpers used by API/server paths; packaged Electron uses the SQLite facade in `main.js`
- **lib/storage.ts** - localStorage abstraction layer
- **next.config.ts** - Static export configuration

### Documentation Links
- Next.js Static Export: https://nextjs.org/docs/app/building-your-application/deploying/static-exports
- Electron IPC: https://www.electronjs.org/docs/latest/tutorial/ipc
- Electron Security: https://www.electronjs.org/docs/latest/tutorial/security
- Prisma with better-sqlite3: https://www.prisma.io/docs/orm/overview/databases/sqlite#better-sqlite3
- React Flow: https://reactflow.dev/learn
- Tiptap: https://tiptap.dev/docs/editor/introduction

### Project Conventions Summary
1. **NO URL navigation** for internal views - use `CustomEvent` dispatch
2. **Protocol registration** MUST be BEFORE `app.whenReady()`
3. **Theme initialization** via inline script in `layout.tsx`
4. **IPC navigation** for cross-page (e.g., `/` → `/kanban`)
5. **Persistence** is split: video notes use `lib/storage.ts`; folders, canvases, and Kanban use SQLite IPC
6. **Event listeners** require cleanup in `useEffect` return
7. **Refs over state** for callbacks to avoid stale closures
8. **Translation keys** use the existing lowerCamelCase JSON keys; keep `en`, `tr`, `de`, and `es` in sync
9. **TypeScript strict mode** enabled (`strict: true`)
10. **Theming** uses CSS variables plus named Tailwind v4 utilities defined in `app/globals.css`

---

**Last Updated:** 2026-12-20  
**Maintained By:** TubeNotes Development Team  
**License:** MIT