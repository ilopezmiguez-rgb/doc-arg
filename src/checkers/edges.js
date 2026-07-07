import { parseFrontmatter } from '../util/md.js';

const EDGE_KEYS = ['routes', 'reads', 'see', 'targets'];

export default {
  id: 'edges',
  title: 'Broken frontmatter targets in memory files',
  run(ctx) {
    const issues = [];
    for (const file of ctx.memoryFiles) {
      const content = ctx.read(file);
      if (content == null) continue;
      const { data } = parseFrontmatter(content);
      for (const key of EDGE_KEYS) {
        const value = data[key];
        if (!value) continue;
        const targets = Array.isArray(value) ? value : [value];
        for (const target of targets) {
          if (typeof target !== 'string' || !target) continue;
          if (!ctx.exists(target)) {
            issues.push({
              checker: 'edges',
              severity: 'error',
              file,
              message: `frontmatter ${key} target not found: ${target}`,
            });
          }
        }
      }
    }
    return issues;
  },
};
