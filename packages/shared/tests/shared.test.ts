import { describe, expect, it } from 'vitest';
import { APP_UPDATES, CURRENT_APP_VERSION, THEME_CATALOG, clamp, getThemeMeta } from '../src/index';
import { applyVersionBump, incrementAppVersion } from '../../../scripts/bump-version.mjs';

describe('@notepad/shared', () => {
  it('provides 4 themes and clamps values safely', () => {
    expect(THEME_CATALOG).toHaveLength(4);
    expect(getThemeMeta('obsidian-dark').mode).toBe('dark');
    expect(clamp(300, 60, 220)).toBe(220);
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
});
