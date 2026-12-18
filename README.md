# NotePad Studio

Offline-first document editing application for **Web & Android**, built with **React 19, TypeScript, Vite, Capacitor, and SQLite** in a `pnpm` monorepo.

## Quick Commands

```powershell
# Install workspace dependencies
pnpm install

# Run web dev server
pnpm dev

# Run TypeScript checks across all packages
pnpm typecheck

# Run all package & app unit/UI tests
pnpm test

# Build web bundle and sync Android Capacitor project
pnpm android:sync

# Open Android Studio
pnpm android:open
```

## Workspace Packages

- `@notepad/shared` (`packages/shared`) — Shared types, theme catalog, constants, utilities
- `@notepad/core` (`packages/core`) — Framework-free document models, validation, text stats, Find & Replace, Markdown
- `@notepad/application` (`packages/application`) — Use cases, reducers, repository & platform ports
- `@notepad/infrastructure` (`packages/infrastructure`) — Capacitor SQLite, Preferences, Filesystem, Share & Back button adapters
- `@notepad/ui` (`packages/ui`) — Reusable React UI components, themes, and responsive CSS
- `notepad-web` (`apps/notepad-web`) — React 19 + Vite + Capacitor Android host app
