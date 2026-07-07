import path from 'node:path';

export default {
  id: 'index-sync',
  title: 'Playbook INDEX in sync with playbook files',
  run(ctx) {
    const dir = `${ctx.memoryDir}/playbooks`;
    const indexFile = `${dir}/INDEX.md`;
    const playbooks = ctx.memoryFiles.filter(
      (f) => f.startsWith(`${dir}/`) && f !== indexFile
    );
    const index = ctx.read(indexFile);

    if (index == null) {
      return playbooks.length
        ? [{
            checker: 'index-sync',
            severity: 'error',
            file: dir,
            message: `${playbooks.length} playbook(s) exist but ${indexFile} is missing`,
          }]
        : [];
    }

    const issues = [];
    for (const f of playbooks) {
      const name = path.posix.basename(f);
      if (!index.includes(name)) {
        issues.push({
          checker: 'index-sync',
          severity: 'error',
          file: indexFile,
          message: `playbook not listed in INDEX: ${f}`,
        });
      }
    }
    return issues;
  },
};
