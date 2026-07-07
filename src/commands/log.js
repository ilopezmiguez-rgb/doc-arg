import fs from 'node:fs';
import path from 'node:path';
import { DOCMEX_DIR } from '../config.js';
import { ensureDir } from '../util/fsx.js';
import { dim, green } from '../util/term.js';

export const EVENT_TYPES = ['note', 'decision', 'ruling', 'gap', 'todo'];

export function eventLogPath(root) {
  return path.join(root, DOCMEX_DIR, 'events', 'log.jsonl');
}

export function log(root, args, flags) {
  const message = args.join(' ').trim();
  if (!message) {
    console.error('usage: docmex log [--type note|decision|ruling|gap|todo] "<message>"');
    return 1;
  }
  const type = flags.type ?? 'note';
  if (!EVENT_TYPES.includes(type)) {
    console.error(`unknown event type "${type}" — expected one of: ${EVENT_TYPES.join(', ')}`);
    return 1;
  }
  const entry = { ts: new Date().toISOString(), type, message };
  const file = eventLogPath(root);
  ensureDir(path.dirname(file));
  fs.appendFileSync(file, JSON.stringify(entry) + '\n');
  console.log(`${green('✓')} logged ${type} ${dim(entry.ts)}`);
  return 0;
}
