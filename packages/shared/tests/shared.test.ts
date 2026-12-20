import { describe, expect, it } from 'vitest';
import {
  APP_UPDATES,
  CURRENT_APP_VERSION,
  THEME_CATALOG,
  clamp,
  compareAppVersions,
  extractReleaseBullets,
  getThemeMeta,
  isNewerAppVersion,
  normalizeVersionString,
} from '../src/index';
import { applyVersionBump, deriveReleaseNotes, incrementAppVersion } from '../../../scripts/bump-version.mjs';

describe('@notepad/shared', () => {
  it('provides 4 themes and clamps values safely', () => {
    expect(THEME_CATALOG).toHaveLength(4);
    expect(getThemeMeta('obsidian-dark').mode).toBe('dark');
    expect(clamp(300, 60, 220)).toBe(220);
  });

  it('compares app versions numerically and parses release bullets cleanly', () => {
    expect(normalizeVersionString('v1.5')).toBe('1.5');
    expect(compareAppVersions('1.10', '1.9')).toBe(1);
    expect(isNewerAppVersion('v1.5', '1.4')).toBe(true);
    expect(isNewerAppVersion('1.4', '1.4')).toBe(false);
    expect(isNewerAppVersion('1.3', '1.4')).toBe(false);
    expect(
      extractReleaseBullets('## What\'s new\n- Added APK updater\n* Blue footer\n- Added APK updater'),
    ).toEqual(['Added APK updater', 'Blue footer']);
  });

  it('keeps CURRENT_APP_VERSION synced with APP_UPDATES and increments cleanly', () => {
    expect(APP_UPDATES.length).toBeGreaterThan(0);
    expect(APP_UPDATES[0].version).toBe(CURRENT_APP_VERSION);
    expect(incrementAppVersion('1.1')).toBe('1.2');
    expect(incrementAppVersion('1.9')).toBe('2.0');

    const sample = [
      `export const CURRENT_APP_VERSION = '1.1';`,
      `export const APP_UPDATES: AppUpdateNote[] = [`,
      `  {`,
      `    version: '1.1',`,
      `    title: 'New Update · Version 1.1',`,
      `    summary: 'Initial release.',`,
      `    highlights: ['Launch splash'],`,
      `  },`,
      `];`,
    ].join('\n');

    const bumped = applyVersionBump(
      sample,
      ['Added PDF export', 'Improved scroll'],
      'Export and scrolling improvements.',
    );
    expect(bumped.nextVersion).toBe('1.2');
    expect(bumped.updatedSource).toContain("export const CURRENT_APP_VERSION = '1.2';");
    expect(bumped.updatedSource).toContain("title: 'New Update · Version 1.2'");
    expect(bumped.updatedSource).toContain("summary: 'Export and scrolling improvements.'");
    expect(bumped.updatedSource).toContain("'Added PDF export',");
    expect(bumped.updatedSource).toContain("version: '1.1'");
  });

  it('ignores branch names like Develop and builds descriptive release bullets', () => {
    const derived = deriveReleaseNotes({
      mergeBody: 'Develop',
      commitSubjects: ['feat(todo):animation-add-option'],
      changedFiles: ['packages/ui/src/components/MobileTodoView.tsx', 'packages/ui/src/styles/studio.css'],
    });
    expect(derived.customSummary).toBe('');
    expect(derived.highlights).toEqual([
      'To-do screen animations and task interactions',
      'Mobile UI visual polish, theme colors, and transitions',
      'Animation add option',
    ]);

    const withBullets = deriveReleaseNotes({
      mergeBody: 'Release v1.5\n- Added Android APK update popup\n- Blue Profile footer',
      commitSubjects: [],
      changedFiles: [],
    });
    expect(withBullets.customSummary).toBe('Release v1.5.');
    expect(withBullets.highlights).toEqual([
      'Added Android APK update popup',
      'Blue Profile footer',
    ]);
  });
});
