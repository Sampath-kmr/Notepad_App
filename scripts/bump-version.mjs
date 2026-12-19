import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CONSTANTS_RELATIVE_PATH = 'packages/shared/src/constants/index.ts';
const MAX_RELEASE_ENTRIES = 10;
const MAX_HIGHLIGHTS = 4;

export function incrementAppVersion(current) {
  const match = /^(\d+)\.(\d+)$/.exec(current.trim());
  if (!match) {
    throw new Error(`Invalid app version "${current}". Expected "<major>.<minor>".`);
  }
  const major = Number(match[1]);
  const minor = Number(match[2]);
  return minor >= 9 ? `${major + 1}.0` : `${major}.${minor + 1}`;
}

export function formatCommitHighlight(subject) {
  const cleaned = subject
    .replace(/\[skip-auto-version\]/gi, '')
    .replace(/^(feat|fix|chore|refactor|style|perf|docs|test|build|ci)(\([^)]*\))?:\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function escapeTsSingleQuote(text) {
  return text.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' ');
}

function readReleaseInfo(cwd) {
  let rawLines = '';
  let customSummary = '';
  try {
    const parents = execSync('git log -n 1 --pretty=%P HEAD', { cwd, encoding: 'utf8' })
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parents.length >= 2) {
      const mergeBody = execSync('git log -n 1 --pretty=%b HEAD', { cwd, encoding: 'utf8' })
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line.length > 0 && !/^(Signed-off-by|Co-authored-by):/i.test(line));
      if (mergeBody) {
        const cleanedSummary = formatCommitHighlight(mergeBody);
        if (cleanedSummary) {
          customSummary = /[.!?]$/.test(cleanedSummary) ? cleanedSummary : `${cleanedSummary}.`;
        }
      }
      rawLines = execSync(`git log --no-merges --pretty=format:%s ${parents[0]}..${parents[1]}`, {
        cwd,
        encoding: 'utf8',
      });
    } else {
      rawLines = execSync('git log -n 8 --no-merges --pretty=format:%s', {
        cwd,
        encoding: 'utf8',
      });
    }
  } catch {
    return {
      customSummary: '',
      highlights: ['Latest improvements, fixes, and UI polish'],
    };
  }

  const seen = new Set();
  const highlights = [];
  for (const line of rawLines.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/\[skip-auto-version\]/i.test(trimmed)) break;
    if (/^(Merge |chore\(release\):)/i.test(trimmed)) continue;
    const formatted = formatCommitHighlight(trimmed);
    if (formatted && !seen.has(formatted.toLowerCase())) {
      seen.add(formatted.toLowerCase());
      highlights.push(formatted);
      if (highlights.length >= MAX_HIGHLIGHTS) break;
    }
  }

  return {
    customSummary,
    highlights:
      highlights.length > 0
        ? highlights
        : [customSummary ? customSummary.replace(/\.$/, '') : 'Latest improvements, fixes, and UI polish'],
  };
}

export function buildNextUpdateBlock(nextVersion, highlights, customSummary = '') {
  const summary =
    customSummary ||
    (highlights.length === 1
      ? `${highlights[0]}.`
      : `${highlights[0]} and ${highlights.length - 1} more improvement${highlights.length > 2 ? 's' : ''}.`);

  const formattedHighlights = highlights
    .map((item) => `      '${escapeTsSingleQuote(item)}',`)
    .join('\n');

  return [
    '  {',
    `    version: '${escapeTsSingleQuote(nextVersion)}',`,
    `    title: 'New Update · Version ${escapeTsSingleQuote(nextVersion)}',`,
    `    summary: '${escapeTsSingleQuote(summary)}',`,
    '    highlights: [',
    formattedHighlights,
    '    ],',
    '  },',
  ].join('\n');
}

export function applyVersionBump(source, highlights, customSummary = '') {
  const versionMatch = /export const CURRENT_APP_VERSION = '([^']+)';/.exec(source);
  if (!versionMatch) {
    throw new Error('Could not locate CURRENT_APP_VERSION in constants/index.ts');
  }
  const currentVersion = versionMatch[1];
  const nextVersion = incrementAppVersion(currentVersion);

  const updatesStart = source.indexOf('export const APP_UPDATES: AppUpdateNote[] = [');
  if (updatesStart === -1) {
    throw new Error('Could not locate APP_UPDATES array in constants/index.ts');
  }
  const arrayOpenBracket = source.indexOf('[', source.indexOf('=', updatesStart)) + 1;
  const arrayEnd = source.indexOf('\n];', arrayOpenBracket);
  if (arrayEnd === -1) {
    throw new Error('Could not locate closing bracket of APP_UPDATES array');
  }

  const existingBody = source.slice(arrayOpenBracket, arrayEnd);
  const entryRegex = /\n\s*\{[\s\S]*?\n\s*\},/g;
  const existingEntries = existingBody.match(entryRegex) ?? [];
  const keptEntries = existingEntries.slice(0, MAX_RELEASE_ENTRIES - 1).join('');

  const newEntry = `\n${buildNextUpdateBlock(nextVersion, highlights, customSummary)}`;
  const updatedSource =
    source
      .slice(0, updatesStart)
      .replace(
        /export const CURRENT_APP_VERSION = '[^']+';/,
        `export const CURRENT_APP_VERSION = '${nextVersion}';`,
      ) +
    source.slice(updatesStart, arrayOpenBracket) +
    newEntry +
    keptEntries +
    source.slice(arrayEnd);

  return { currentVersion, nextVersion, updatedSource };
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const cwd = process.cwd();
  const constantsPath = resolve(cwd, CONSTANTS_RELATIVE_PATH);
  const source = readFileSync(constantsPath, 'utf8');
  const { customSummary, highlights } = readReleaseInfo(cwd);
  const { currentVersion, nextVersion, updatedSource } = applyVersionBump(
    source,
    highlights,
    customSummary,
  );

  if (!dryRun) {
    writeFileSync(constantsPath, updatedSource, 'utf8');
  }
  console.log(
    `${dryRun ? '[dry-run] ' : ''}Version bumped: ${currentVersion} -> ${nextVersion} (${highlights.length} highlights)`,
  );
}

const isEntrypoint = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isEntrypoint) {
  main();
}
