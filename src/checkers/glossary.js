import { stripCode, lineOf } from '../util/md.js';
import { parseGlossaryRows } from './shared.js';

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default {
  id: 'glossary',
  title: 'Terminology drift against the glossary',
  run(ctx) {
    const rows = parseGlossaryRows(ctx);
    if (!rows.length) return [];
    const issues = [];

    for (const file of ctx.docFiles) {
      const content = ctx.read(file);
      if (content == null) continue;
      const clean = stripCode(content);

      for (const { term, avoid } of rows) {
        for (const variant of avoid) {
          // Case-only variants (e.g. "Email" for "email") need a
          // case-sensitive match; spelled-differently variants do not.
          const caseOnly = variant.toLowerCase() === term.toLowerCase();
          const re = new RegExp(`\\b${escapeRegex(variant)}\\b`, caseOnly ? 'g' : 'gi');
          const matches = [...clean.matchAll(re)]
            // A case-insensitive variant match that happens to equal the
            // canonical term exactly is correct usage, not drift.
            .filter((m) => caseOnly || m[0] !== term);
          if (matches.length) {
            issues.push({
              checker: 'glossary',
              severity: 'warning',
              file,
              line: lineOf(clean, matches[0].index),
              message: `uses "${variant}" ×${matches.length} — glossary says "${term}"`,
            });
          }
        }
      }
    }
    return issues;
  },
};
