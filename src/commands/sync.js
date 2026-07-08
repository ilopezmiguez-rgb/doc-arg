import fs from 'node:fs';
import path from 'node:path';
import { buildContext } from '../context.js';
import { checkers, runCheckers } from '../checkers/index.js';
import { DOCARG_DIR } from '../config.js';
import { ensureDir } from '../util/fsx.js';
import { bold, dim, green } from '../util/term.js';

const FIX_HINTS = {
  'broken-link': 'Update the link to the file’s new location, or remove it if the target is gone for good.',
  anchor: 'Point the fragment at an existing heading in the target file (GitHub slug rules), or drop the fragment.',
  edges: 'Fix the frontmatter path, or remove the edge if the target file was deleted.',
  'index-sync': 'Add a row for the playbook to playbooks/INDEX.md with a one-line "when to use".',
  'map-sync': 'Update the MAP.md row: fix the doc path, or adjust the covers glob to match real source paths.',
  coverage: 'Add the doc to context/inventory.md (and coverage/MAP.md if it describes code). For uncovered code, write or map a doc.',
  staleness: 'Re-read the doc against the recent commits to its covered code; update it, then commit the doc so the clock resets.',
  glossary: 'Replace the flagged variant with the canonical term, or update the glossary if the ruling changed.',
  'todo-marker': 'Resolve the marker: write the missing content, or delete the marker if it no longer applies.',
  router: 'Add the memory file to a routing row in ROUTER.md, or delete the file if it is no longer needed.',
  'tool-config': 'Run `docarg setup --force` to append the anchor block to the agent config file.',
};

export function sync(root, flags) {
  const ctx = buildContext(root);
  const result = runCheckers(ctx);

  if (!result.issues.length) {
    console.log(green('✓') + ' documentation memory is in sync — nothing to fix.');
    return 0;
  }

  const planPath = path.join(DOCARG_DIR, 'SYNC.md');
  const plan = renderPlan(result);
  ensureDir(path.join(root, DOCARG_DIR));
  fs.writeFileSync(path.join(root, planPath), plan);

  console.log(bold('docarg sync') + dim(`  ·  score ${result.score}/100`));
  console.log();
  console.log(`  ${result.issues.length} issue(s) found. Fix plan written to ${bold(planPath)}.`);
  console.log();
  console.log('  Hand it to your agent:');
  console.log(dim(`    "Work through ${planPath} top to bottom. Fix each item in the`));
  console.log(dim('     underlying docs or memory files, check it off, then run'));
  console.log(dim('     `docarg check` and repeat until the score stops improving."'));
  return 1;
}

function renderPlan(result) {
  const byChecker = new Map();
  for (const issue of result.issues) {
    if (!byChecker.has(issue.checker)) byChecker.set(issue.checker, []);
    byChecker.get(issue.checker).push(issue);
  }

  let out = `# docarg sync plan\n\nScore before: ${result.score}/100 — ${result.issues.length} issue(s).\n`;
  out += `Work top to bottom (errors first). Check items off as you fix them,\nthen run \`docarg check\`.\n`;

  const order = ['error', 'warning', 'info'];
  const sorted = [...byChecker.entries()].sort(
    (a, b) => order.indexOf(worst(a[1])) - order.indexOf(worst(b[1]))
  );

  for (const [id, issues] of sorted) {
    const title = checkers.find((c) => c.id === id)?.title ?? '';
    out += `\n## ${id} — ${issues.length} issue(s)\n\n`;
    out += `${title}. How to fix: ${FIX_HINTS[id] ?? ''}\n\n`;
    for (const issue of issues) {
      const loc = issue.line ? `${issue.file}:${issue.line}` : issue.file;
      out += `- [ ] \`${loc}\` — ${issue.message} *(${issue.severity})*\n`;
    }
  }
  return out;
}

function worst(issues) {
  if (issues.some((i) => i.severity === 'error')) return 'error';
  if (issues.some((i) => i.severity === 'warning')) return 'warning';
  return 'info';
}
