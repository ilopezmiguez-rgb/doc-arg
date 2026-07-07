import { extractLinks, slugSet } from '../util/md.js';
import { isExternal, resolveLink } from './shared.js';

export default {
  id: 'anchor',
  title: 'Links pointing at headings that do not exist',
  run(ctx) {
    const issues = [];
    const slugCache = new Map();
    const slugsFor = (file) => {
      if (!slugCache.has(file)) {
        const content = ctx.read(file);
        slugCache.set(file, content == null ? null : slugSet(content));
      }
      return slugCache.get(file);
    };

    for (const file of [...ctx.docFiles, ...ctx.memoryFiles]) {
      const content = ctx.read(file);
      if (content == null) continue;
      for (const link of extractLinks(content)) {
        if (link.url.includes('://') || /^(https?:|mailto:|tel:|data:|\{)/i.test(link.url)) continue;
        const hashIdx = link.url.indexOf('#');
        if (hashIdx === -1) continue;
        const targetPart = link.url.slice(0, hashIdx);
        const target = targetPart ? resolveLink(file, targetPart) : file;
        if (!target.endsWith('.md') || !ctx.exists(target)) continue;
        const fragment = decodeURIComponent(link.url.slice(hashIdx + 1)).toLowerCase();
        if (!fragment) continue;
        const slugs = slugsFor(target);
        if (slugs && !slugs.has(fragment)) {
          issues.push({
            checker: 'anchor',
            severity: 'warning',
            file,
            line: link.line,
            message: `anchor #${fragment} not found in ${target}`,
          });
        }
      }
    }
    return issues;
  },
};
