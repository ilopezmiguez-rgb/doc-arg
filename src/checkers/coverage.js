import { matchGlob } from '../util/fsx.js';
import { parseMapRows, mapPath, inventoryPath } from './shared.js';

export default {
  id: 'coverage',
  title: 'Docs tracked in inventory/MAP; must-document code covered',
  run(ctx) {
    const issues = [];
    const mapContent = ctx.read(mapPath(ctx)) ?? '';
    const invContent = ctx.read(inventoryPath(ctx)) ?? '';
    const tracked = mapContent + '\n' + invContent;

    for (const doc of ctx.docFiles) {
      if (!tracked.includes(doc)) {
        issues.push({
          checker: 'coverage',
          severity: 'info',
          file: doc,
          message: `doc not listed in inventory.md or MAP.md`,
        });
      }
    }

    const coverGlobs = parseMapRows(ctx).flatMap((r) => r.covers);
    for (const glob of ctx.config.mustDocument) {
      const files = ctx.allFiles.filter((f) => matchGlob(f, glob));
      const uncovered = files.filter((f) => !coverGlobs.some((g) => matchGlob(f, g)));
      if (uncovered.length) {
        issues.push({
          checker: 'coverage',
          severity: 'warning',
          file: mapPath(ctx),
          message: `${uncovered.length} file(s) matching mustDocument glob "${glob}" have no doc coverage (e.g. ${uncovered[0]})`,
        });
      }
    }
    return issues;
  },
};
