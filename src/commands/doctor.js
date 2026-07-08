import fs from 'node:fs';
import path from 'node:path';
import { buildContext } from '../context.js';
import { runCheckers } from '../checkers/index.js';
import { hasScaffold, DOCARG_DIR } from '../config.js';
import { templates, TOOL_CONFIGS, ANCHOR_START } from '../scaffold.js';
import { eventLogPath } from './log.js';
import { bold, dim, green, red, yellow } from '../util/term.js';

export function doctor(root) {
  console.log(bold('docarg doctor'));
  console.log();

  const ok = (label, extra = '') => console.log(`  ${green('✓')} ${label} ${dim(extra)}`);
  const bad = (label, extra = '') => console.log(`  ${red('✖')} ${label} ${dim(extra)}`);

  if (!hasScaffold(root)) {
    bad('.docarg/config.json missing', '— run `docarg setup`');
    return 1;
  }
  ok('.docarg/config.json');

  const ctx = buildContext(root);

  for (const rel of Object.keys(templates(ctx.memoryDir))) {
    fs.existsSync(path.join(root, rel)) ? ok(rel) : bad(rel, '— run `docarg setup --force`');
  }

  const anchored = TOOL_CONFIGS.filter((f) => {
    const content = ctx.read(f);
    return content != null && content.includes(ANCHOR_START);
  });
  anchored.length
    ? ok(`anchor block in ${anchored.join(', ')}`)
    : bad('no agent config carries the docarg anchor', '— run `docarg setup --force`');

  let events = 0;
  try {
    events = fs.readFileSync(eventLogPath(root), 'utf8').split('\n').filter(Boolean).length;
  } catch {
    // no log yet
  }
  ok(`event log`, `${events} event(s)`);
  ctx.git.available ? ok('git repository', 'staleness checker active') : console.log(`  ${yellow('⚠')} not a git repository ${dim('— staleness checker inactive')}`);
  ok(`docs scanned`, `${ctx.docFiles.length} file(s) via ${ctx.config.docsGlobs.join(', ')}`);

  const result = runCheckers(ctx);
  console.log();
  console.log(`  drift score ${bold(`${result.score}/100`)} ${dim('— details via `docarg check`')}`);
  return 0;
}
