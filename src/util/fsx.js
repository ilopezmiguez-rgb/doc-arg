import fs from 'node:fs';
import path from 'node:path';

const SKIP_DIRS = new Set([
  '.git', 'node_modules', 'dist', 'build', 'out', 'vendor', 'coverage',
  '.next', '.docarg', '__pycache__', 'target', '.venv', 'venv',
]);

/** Recursively list files and dirs under root as forward-slash relative paths. */
export function walk(root) {
  const files = [];
  const dirs = new Set();
  (function rec(rel) {
    let entries;
    try {
      entries = fs.readdirSync(path.join(root, rel), { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (SKIP_DIRS.has(e.name)) continue;
        if (e.name.startsWith('.') && e.name !== '.github') continue;
        dirs.add(r);
        rec(r);
      } else if (e.isFile()) {
        files.push(r);
      }
    }
  })('');
  return { files, dirs };
}

const regexCache = new Map();

/** Convert a glob (supporting **, *, ?) to an anchored RegExp. */
export function globToRegex(glob) {
  if (regexCache.has(glob)) return regexCache.get(glob);
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        re += '.*';
        i++;
        if (glob[i + 1] === '/') i++;
      } else {
        re += '[^/]*';
      }
    } else if (c === '?') {
      re += '[^/]';
    } else if ('\\^$.|+()[]{}'.includes(c)) {
      re += '\\' + c;
    } else {
      re += c;
    }
  }
  const compiled = new RegExp(`^${re}$`);
  regexCache.set(glob, compiled);
  return compiled;
}

export function matchGlob(file, glob) {
  return globToRegex(glob).test(file);
}

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

export function readIfExists(absPath) {
  try {
    return fs.readFileSync(absPath, 'utf8');
  } catch {
    return null;
  }
}
