import { stripCode, lineOf } from '../util/md.js';

const MARKER_RE = /\b(TODO|FIXME|TKTK|TBD)\b|lorem ipsum/g;

export default {
  id: 'todo-marker',
  title: 'Unresolved markers in docs and memory files',
  run(ctx) {
    const issues = [];
    for (const file of [...ctx.docFiles, ...ctx.memoryFiles]) {
      const content = ctx.read(file);
      if (content == null) continue;
      const clean = stripCode(content);
      const matches = [...clean.matchAll(new RegExp(MARKER_RE.source, 'gi'))]
        // TODO/FIXME/TBD only count when written in caps (marker convention);
        // "lorem ipsum" counts in any case.
        .filter((m) => (m[1] ? m[1] === m[1].toUpperCase() : true));
      if (!matches.length) continue;
      const counts = {};
      for (const m of matches) {
        const key = (m[1] ?? 'lorem ipsum').toUpperCase();
        counts[key] = (counts[key] ?? 0) + 1;
      }
      const summary = Object.entries(counts)
        .map(([k, n]) => (n > 1 ? `${k} ×${n}` : k))
        .join(', ');
      issues.push({
        checker: 'todo-marker',
        severity: 'warning',
        file,
        line: lineOf(clean, matches[0].index),
        message: `unresolved marker(s): ${summary}`,
      });
    }
    return issues;
  },
};
