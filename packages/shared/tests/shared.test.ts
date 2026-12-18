import { describe, expect, it } from 'vitest';
import { THEME_CATALOG, clamp, getThemeMeta } from '../src/index';

describe('@notepad/shared', () => {
  it('provides 4 themes and clamps values safely', () => {
    expect(THEME_CATALOG).toHaveLength(4);
    expect(getThemeMeta('obsidian-dark').mode).toBe('dark');
    expect(clamp(300, 60, 220)).toBe(220);
  });
});
