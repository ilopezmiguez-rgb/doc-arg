import fs from 'node:fs';
import { eventLogPath } from './log.js';
import { bold, dim, cyan } from '../util/term.js';

export function timeline(root, flags) {
  const limit = flags.n ? Number(flags.n) : 20;
  let raw;
  try {
    raw = fs.readFileSync(eventLogPath(root), 'utf8');
  } catch {
    console.log('no events yet — record one with `docarg log "<message>"`.');
    return 0;
  }

  const entries = raw
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .filter((e) => !flags.type || e.type === flags.type)
    .slice(-limit);

  if (!entries.length) {
    console.log('no matching events.');
    return 0;
  }

  console.log(bold('docarg timeline') + dim(`  ·  last ${entries.length} event(s)`));
  for (const e of entries) {
    const when = (e.ts ?? '').replace('T', ' ').slice(0, 16);
    console.log(`  ${dim(when)}  ${cyan((e.type ?? 'note').padEnd(8))}  ${e.message}`);
  }
  return 0;
}
