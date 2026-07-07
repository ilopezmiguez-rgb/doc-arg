import { ANCHOR_START, TOOL_CONFIGS } from '../scaffold.js';

export default {
  id: 'tool-config',
  title: 'Agent config files carry the docmex anchor',
  run(ctx) {
    const existing = TOOL_CONFIGS.filter((f) => ctx.exists(f));
    if (!existing.length) {
      return [{
        checker: 'tool-config',
        severity: 'info',
        file: '.',
        message: 'no agent config file (CLAUDE.md, AGENTS.md, …) — run `docmex setup` to create one',
      }];
    }
    const issues = [];
    for (const f of existing) {
      const content = ctx.read(f);
      if (content != null && !content.includes(ANCHOR_START)) {
        issues.push({
          checker: 'tool-config',
          severity: 'warning',
          file: f,
          message: 'missing the docmex anchor block — agents using this tool will not find the router',
        });
      }
    }
    return issues;
  },
};
