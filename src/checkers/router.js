import path from 'node:path';

export default {
  id: 'router',
  title: 'Router exists and reaches every memory file',
  run(ctx) {
    const routerFile = `${ctx.memoryDir}/ROUTER.md`;
    const indexFile = `${ctx.memoryDir}/playbooks/INDEX.md`;
    const router = ctx.read(routerFile);

    if (router == null) {
      return [{
        checker: 'router',
        severity: 'error',
        file: routerFile,
        message: 'ROUTER.md is missing — run `docarg setup`',
      }];
    }

    const haystack = router + '\n' + (ctx.read(indexFile) ?? '');
    const issues = [];
    for (const f of ctx.memoryFiles) {
      if (f === routerFile || f === indexFile) continue;
      const name = path.posix.basename(f);
      if (!haystack.includes(name) && !haystack.includes(f)) {
        issues.push({
          checker: 'router',
          severity: 'warning',
          file: f,
          message: 'memory file unreachable from ROUTER.md or playbooks INDEX',
        });
      }
    }
    return issues;
  },
};
