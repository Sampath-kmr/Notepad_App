export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `doc_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function normalizeVersionString(raw: string): string {
  return raw.trim().replace(/^[vV]+/, '');
}

function parseVersionParts(version: string): number[] | null {
  const normalized = normalizeVersionString(version);
  if (!normalized) return null;
  const parts = normalized.split('.');
  if (parts.some((part) => !/^\d+$/.test(part))) {
    return null;
  }
  return parts.map((part) => Number(part));
}

export function compareAppVersions(left: string, right: string): number {
  const leftParts = parseVersionParts(left);
  const rightParts = parseVersionParts(right);
  if (!leftParts || !rightParts) return 0;

  const maxLen = Math.max(leftParts.length, rightParts.length);
  for (let i = 0; i < maxLen; i += 1) {
    const a = leftParts[i] ?? 0;
    const b = rightParts[i] ?? 0;
    if (a > b) return 1;
    if (a < b) return -1;
  }
  return 0;
}

export function isNewerAppVersion(candidate: string, current: string): boolean {
  return compareAppVersions(candidate, current) > 0;
}

export function extractReleaseBullets(markdown: string, maxItems = 4): string[] {
  const bullets: string[] = [];
  const seen = new Set<string>();

  for (const rawLine of markdown.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (/^#{1,6}\s/.test(trimmed)) continue;
    const cleaned = trimmed
      .replace(/^[-*•]\s+/, '')
      .replace(/^\d+\.\s+/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    bullets.push(cleaned);
    if (bullets.length >= maxItems) break;
  }

  return bullets;
}
