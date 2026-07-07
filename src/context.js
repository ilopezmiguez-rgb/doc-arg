import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from './config.js';
import { walk, matchGlob } from './util/fsx.js';
import { makeGit } from './util/git.js';

/** Build the shared context all checkers and commands operate on. */
export function buildContext(root) {
  const config = loadConfig(root);
  const { files, dirs } = walk(root);
  const fileSet = new Set(files);
  const memoryDir = config.memoryDir;

  const memoryFiles = files.filter((f) => f.startsWith(`${memoryDir}/`) && f.endsWith('.md'));
  const docFiles = files.filter(
    (f) => !f.startsWith(`${memoryDir}/`) && config.docsGlobs.some((g) => matchGlob(f, g))
  );

  const cache = new Map();

  return {
    root,
    config,
    memoryDir,
    allFiles: files,
    fileSet,
    docFiles,
    memoryFiles,
    git: makeGit(root),

    read(rel) {
      if (!cache.has(rel)) {
        try {
          cache.set(rel, fs.readFileSync(path.join(root, rel), 'utf8'));
        } catch {
          cache.set(rel, null);
        }
      }
      return cache.get(rel);
    },

    exists(rel) {
      if (rel === '' || rel === '.') return true;
      return fileSet.has(rel) || dirs.has(rel) || fs.existsSync(path.join(root, rel));
    },
  };
}
