import { parseMapRows } from './shared.js';

export default {
  id: 'staleness',
  title: 'Docs left behind by code changes (git)',
  run(ctx) {
    const rows = parseMapRows(ctx);
    if (!rows.length) return [];
    if (!ctx.git.available) {
      return [{
        checker: 'staleness',
        severity: 'info',
        file: '.',
        message: 'not a git repository — staleness cannot be measured',
      }];
    }

    const { maxDays, maxCodeCommits } = ctx.config.staleness;
    const issues = [];

    for (const row of rows) {
      const docISO = ctx.git.lastCommitISO(row.doc);
      if (!docISO) continue; // untracked or missing — map-sync handles missing
      const commits = row.covers.reduce(
        (sum, glob) => sum + ctx.git.countCommitsSince(docISO, glob),
        0
      );
      const ageDays = Math.floor((Date.now() - Date.parse(docISO)) / 86_400_000);

      if (commits > maxCodeCommits) {
        issues.push({
          checker: 'staleness',
          severity: 'warning',
          file: row.doc,
          message: `unchanged since ${docISO.slice(0, 10)} while ${commits} commits touched ${row.covers.join(', ')}`,
        });
      } else if (commits > 0 && ageDays > maxDays) {
        issues.push({
          checker: 'staleness',
          severity: 'info',
          file: row.doc,
          message: `${ageDays} days old with ${commits} newer commit(s) on ${row.covers.join(', ')} — worth a review`,
        });
      }
    }
    return issues;
  },
};
