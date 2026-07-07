import { extractLinks } from '../util/md.js';
import { isExternal, resolveLink } from './shared.js';

export default {
  id: 'broken-link',
  title: 'Dead links in docs and memory files',
  run(ctx) {
    const issues = [];
    for (const file of [...ctx.docFiles, ...ctx.memoryFiles]) {
      const content = ctx.read(file);
      if (content == null) continue;
      for (const link of extractLinks(content)) {
        if (isExternal(link.url)) continue;
        const target = link.url.split('#')[0];
        if (!target) continue; // same-file fragment — anchor checker's job
        if (!ctx.exists(resolveLink(file, target))) {
          issues.push({
            checker: 'broken-link',
            severity: 'error',
            file,
            line: link.line,
            message: `link target not found: ${link.url}`,
          });
        }
      }
    }
    return issues;
  },
};
