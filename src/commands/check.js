import { buildContext } from '../context.js';
import { checkers, runCheckers } from '../checkers/index.js';
import { bold, dim, green, red, yellow, cyan, SEVERITY_ICON } from '../util/term.js';

const MAX_SHOWN = 10;

export function check(root, flags) {
  const ctx = buildContext(root);
  const result = runCheckers(ctx);

  if (flags.json) {
    console.log(JSON.stringify({ score: result.score, counts: result.counts, issues: result.issues }, null, 2));
  } else {
    printReport(ctx, result, flags);
  }

  const failUnder = flags['fail-under'] != null ? Number(flags['fail-under']) : ctx.config.failUnder;
  if (result.counts.error > 0 || result.score < failUnder) return 1;
  return 0;
}

export function printReport(ctx, result, flags = {}) {
  console.log(bold('docarg check') + dim(`  ·  ${ctx.docFiles.length} docs, ${ctx.memoryFiles.length} memory files`));
  console.log();

  const byChecker = new Map(result.ran.map((id) => [id, []]));
  for (const issue of result.issues) byChecker.get(issue.checker)?.push(issue);

  for (const id of result.ran) {
    const issues = byChecker.get(id);
    const title = checkers.find((c) => c.id === id)?.title ?? '';
    if (!issues.length) {
      console.log(`  ${green('✓')} ${id.padEnd(12)} ${dim('ok')}`);
      continue;
    }
    const label = summarize(issues);
    const worst = issues.some((i) => i.severity === 'error') ? 'error'
      : issues.some((i) => i.severity === 'warning') ? 'warning' : 'info';
    console.log(`  ${SEVERITY_ICON[worst]} ${id.padEnd(12)} ${label}  ${dim(title)}`);
    const shown = flags.all ? issues : issues.slice(0, MAX_SHOWN);
    for (const issue of shown) {
      const loc = issue.line ? `${issue.file}:${issue.line}` : issue.file;
      console.log(`      ${cyan(loc)}  ${issue.message}`);
    }
    if (issues.length > shown.length) {
      console.log(dim(`      … ${issues.length - shown.length} more (use --all)`));
    }
  }

  console.log();
  const { error, warning, info } = result.counts;
  const scoreColor = result.score >= 90 ? green : result.score >= 70 ? yellow : red;
  console.log(
    `  score ${scoreColor(bold(`${result.score}/100`))}` +
      dim(`   ·   ${error} error(s), ${warning} warning(s), ${info} info`)
  );
}

function summarize(issues) {
  const counts = { error: 0, warning: 0, info: 0 };
  for (const i of issues) counts[i.severity]++;
  return [
    counts.error && red(`${counts.error} error(s)`),
    counts.warning && yellow(`${counts.warning} warning(s)`),
    counts.info && cyan(`${counts.info} info`),
  ]
    .filter(Boolean)
    .join(', ');
}
