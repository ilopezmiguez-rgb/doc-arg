import { matchGlob } from '../util/fsx.js';
import { parseMapRows, mapPath } from './shared.js';

export default {
  id: 'map-sync',
  title: 'Coverage map rows match reality',
  run(ctx) {
    const issues = [];
    const file = mapPath(ctx);
    for (const row of parseMapRows(ctx)) {
      if (!ctx.exists(row.doc)) {
        issues.push({
          checker: 'map-sync',
          severity: 'error',
          file,
          line: row.line,
          message: `mapped doc does not exist: ${row.doc}`,
        });
      }
      for (const glob of row.covers) {
        if (!ctx.allFiles.some((f) => matchGlob(f, glob))) {
          issues.push({
            checker: 'map-sync',
            severity: 'warning',
            file,
            line: row.line,
            message: `covers glob matches no files: ${glob}`,
          });
        }
      }
    }
    return issues;
  },
};
