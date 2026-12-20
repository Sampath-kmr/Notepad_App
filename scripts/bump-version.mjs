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

const GENERIC_TITLES = new Set([
  'develop',
  'main',
  'master',
  'release',
  'update',
  'updates',
  'changes',
  'new changes',
  'new changes from the versions',
  'development',
]);

const AREA_DESCRIPTIONS = [
  { pattern: /ApkUpdatePopup\.tsx$|nativePlatformAdapter\.ts$/i, text: 'In-app Android APK update checker and download popup' },
  { pattern: /MobileTodoView\.tsx$/i, text: 'To-do screen animations and task interactions' },
  { pattern: /MobileNotesList\.tsx$/i, text: 'Notes list layout and notification updates' },
  { pattern: /MobileMeView\.tsx$/i, text: 'Profile (Me) screen styling and controls' },
  { pattern: /MobileNavigation\.tsx$|TabTransitionOverlay\.tsx$/i, text: 'Tab bar colors and smoother tab transition visuals' },
  { pattern: /WelcomeSlidePopup\.tsx$|AppLaunchLoader\.tsx$|PullToRefresh\.tsx$/i, text: 'Launch loader, welcome banner, and pull-to-refresh polish' },
  { pattern: /studio\.css$/i, text: 'Mobile UI visual polish, theme colors, and transitions' },
  { pattern: /android-apk\.yml$|build\.gradle$|AndroidManifest\.xml$/i, text: 'Automated Android APK release build pipeline' },
  { pattern: /auto-version\.yml$|bump-version\.mjs$/i, text: 'Automated version bump and release note generation' },
];

export function formatCommitHighlight(subject) {
  const cleaned = subject
    .replace(/\[skip-auto-version\]/gi, '')
    .replace(/^(feat|fix|chore|refactor|style|perf|docs|test|build|ci)(\([^)]*\))?:\s*/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function isGenericTitle(text) {
  const normalized = text.replace(/[.!?]+$/g, '').trim().toLowerCase();
  if (!normalized || GENERIC_TITLES.has(normalized)) return true;
  if (/^(merge |chore\(release\):)/i.test(normalized)) return true;
  return normalized.split(/\s+/).length <= 1 && /^(develop|main|changes|update|fix)$/i.test(normalized);
}

export function deriveReleaseNotes({ mergeBody = '', commitSubjects = [], changedFiles = [] }) {
  const bodyLines = mergeBody
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !/^(Signed-off-by|Co-authored-by):/i.test(line));

  let customSummary = '';
  const bodyBullets = [];

  for (const line of bodyLines) {
    if (/^[-*•]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      const cleanedBullet = formatCommitHighlight(line.replace(/^[-*•]\s+|^\d+\.\s+/, ''));
      if (cleanedBullet && !isGenericTitle(cleanedBullet)) {
        bodyBullets.push(cleanedBullet);
      }
      continue;
    }
    if (!customSummary && !/^#{1,6}\s/.test(line)) {
      const candidate = formatCommitHighlight(line);
      if (candidate && !isGenericTitle(candidate)) {
        customSummary = /[.!?]$/.test(candidate) ? candidate : `${candidate}.`;
      }
    }
  }

  const seen = new Set();
  const highlights = [];
  const pushHighlight = (text) => {
    const cleaned = text.trim();
    if (!cleaned || isGenericTitle(cleaned)) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    highlights.push(cleaned);
  };

  for (const bullet of bodyBullets) {
    pushHighlight(bullet);
    if (highlights.length >= MAX_HIGHLIGHTS) break;
  }

  if (highlights.length < MAX_HIGHLIGHTS) {
    for (const file of changedFiles) {
      const match = AREA_DESCRIPTIONS.find((rule) => rule.pattern.test(file));
      if (match) {
        pushHighlight(match.text);
        if (highlights.length >= MAX_HIGHLIGHTS) break;
      }
    }
  }

  if (highlights.length < MAX_HIGHLIGHTS) {
    for (const subject of commitSubjects) {
      const trimmed = subject.trim();
      if (!trimmed) continue;
      if (/\[skip-auto-version\]/i.test(trimmed)) break;
      if (/^(Merge |chore\(release\):)/i.test(trimmed)) continue;
      const formatted = formatCommitHighlight(trimmed);
      if (formatted && formatted.split(/\s+/).length >= 3) {
        pushHighlight(formatted);
        if (highlights.length >= MAX_HIGHLIGHTS) break;
      }
    }
  }

  if (highlights.length === 0) {
    for (const subject of commitSubjects) {
      const trimmed = subject.trim();
      if (!trimmed || /^(Merge |chore\(release\):)/i.test(trimmed)) continue;
      if (/\[skip-auto-version\]/i.test(trimmed)) break;
      pushHighlight(formatCommitHighlight(trimmed));
      if (highlights.length >= MAX_HIGHLIGHTS) break;
    }
  }

  const finalHighlights =
    highlights.length > 0 ? highlights : ['Latest feature improvements, UI polish, and bug fixes'];

  return {
    customSummary,
    highlights: finalHighlights,
  };
}

function escapeTsSingleQuote(text) {
  return text.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' ');
}

function readReleaseInfo(cwd) {
  let mergeBody = '';
  let rawLines = '';
  let rawFiles = '';
  try {
    const parents = execSync('git log -n 1 --pretty=%P HEAD', { cwd, encoding: 'utf8' })
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parents.length >= 2) {
      mergeBody = execSync('git log -n 1 --pretty=%b HEAD', { cwd, encoding: 'utf8' });
      rawLines = execSync(`git log --no-merges --pretty=format:%s ${parents[0]}..${parents[1]}`, {
        cwd,
        encoding: 'utf8',
      });
      rawFiles = execSync(`git diff --name-only ${parents[0]} ${parents[1]}`, {
        cwd,
        encoding: 'utf8',
      });
    } else {
      rawLines = execSync('git log -n 8 --no-merges --pretty=format:%s', {
        cwd,
        encoding: 'utf8',
      });
      rawFiles = execSync('git diff-tree --no-commit-id --name-only -r HEAD', {
        cwd,
        encoding: 'utf8',
      });
    }
  } catch {
    return {
      customSummary: '',
      highlights: ['Latest feature improvements, UI polish, and bug fixes'],
    };
  }

  return deriveReleaseNotes({
    mergeBody,
    commitSubjects: rawLines.split(/\r?\n/),
    changedFiles: rawFiles.split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
  });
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
