import fs from 'node:fs';
import path from 'node:path';

export const DOCARG_DIR = '.docarg';

export const DEFAULT_CONFIG = {
  version: 1,
  memoryDir: 'docmemory',
  docsGlobs: ['README.md', 'docs/**/*.md'],
  // Code globs that must be covered by at least one row in coverage/MAP.md.
  mustDocument: [],
  staleness: { maxDays: 90, maxCodeCommits: 25 },
  // Exit non-zero from `docarg check` when the score drops below this.
  failUnder: 0,
  disabledCheckers: [],
};

export function configPath(root) {
  return path.join(root, DOCARG_DIR, 'config.json');
}

export function loadConfig(root) {
  let user = {};
  try {
    user = JSON.parse(fs.readFileSync(configPath(root), 'utf8'));
  } catch {
    // no config yet — defaults apply
  }
  return {
    ...DEFAULT_CONFIG,
    ...user,
    staleness: { ...DEFAULT_CONFIG.staleness, ...(user.staleness ?? {}) },
  };
}

export function hasScaffold(root) {
  return fs.existsSync(configPath(root));
}
