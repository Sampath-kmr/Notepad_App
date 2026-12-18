# NotePad Studio — Architecture Overview

`NotePad Studio` implements a **4-Layer Modular Monorepo Architecture**:

1. **Presentation Layer (`@notepad/ui` & `apps/notepad-web`)**: `TitleBar`, `DocumentTabs`, `MenuBar`, `EditorCanvas`, `FindReplaceBar`, `DocumentsSidebar`, `StatusBar`, `ThemeSelector`, `MobileNavigation`, `Modals`.
2. **Application Layer (`@notepad/application`)**: `DocumentUseCases`, `notepadReducer`, and port interfaces (`DocumentRepository`, `PreferencesRepository`, `FileSystemPort`, `NativePlatformPort`).
3. **Core Domain Layer (`@notepad/core`)**: Pure TypeScript document lifecycle, validation, cursor/text statistics, Find & Replace engine, and Markdown processing with zero React/Capacitor dependencies.
4. **Infrastructure Layer (`@notepad/infrastructure`)**:
   - `SqliteDocumentRepository` (`@capacitor-community/sqlite` on Android, `SessionStorageAdapter` fallback on web/tests)
   - `CapacitorPreferencesAdapter` (`@capacitor/preferences`)
   - `CapacitorFileSystemService` (`@capacitor/filesystem` + Web File System Access API / Blob fallback)
   - `CapacitorNativePlatformAdapter` (`@capacitor/app` back button + `@capacitor/share`)
