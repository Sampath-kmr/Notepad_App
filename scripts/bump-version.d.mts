export function incrementAppVersion(current: string): string;
export function formatCommitHighlight(subject: string): string;
export function buildNextUpdateBlock(
  nextVersion: string,
  highlights: string[],
  customSummary?: string,
): string;
export function applyVersionBump(
  source: string,
  highlights: string[],
  customSummary?: string,
): { currentVersion: string; nextVersion: string; updatedSource: string };
