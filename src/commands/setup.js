import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_CONFIG, hasScaffold } from '../config.js';
import { writeScaffold, installAnchors } from '../scaffold.js';
import { bold, green, dim, cyan } from '../util/term.js';

function detectDocsGlobs(root) {
  const globs = [];
  if (fs.existsSync(path.join(root, 'README.md'))) globs.push('README.md');
  for (const dir of ['docs', 'doc', 'documentation', 'website/docs']) {
    if (fs.existsSync(path.join(root, dir))) globs.push(`${dir}/**/*.md`);
  }
  return globs.length ? globs : DEFAULT_CONFIG.docsGlobs;
}

export function setup(root, flags) {
  if (hasScaffold(root) && !flags.force) {
    console.log('docarg is already set up here (.docarg/config.json exists).');
    console.log(dim('Existing files are never overwritten; use --force to fill in missing pieces.'));
    return 0;
  }

  const config = { ...DEFAULT_CONFIG, docsGlobs: detectDocsGlobs(root) };
  const { created } = writeScaffold(root, config);
  const anchored = installAnchors(root, config.memoryDir);

  console.log(bold('docarg setup'));
  for (const f of created) console.log(`  ${green('+')} ${f}`);
  for (const f of anchored) console.log(`  ${green('~')} ${f} ${dim('(anchor block appended)')}`);
  console.log();
  console.log(`Docs globs: ${cyan(config.docsGlobs.join(', '))} ${dim('(edit .docarg/config.json)')}`);
  console.log();
  console.log(bold('Next: have your agent populate the memory.') + ' Suggested prompt:');
  console.log(dim('  "Read docmemory/ROUTER.md, then resolve every TODO(agent) marker in'));
  console.log(dim('   docmemory/: inventory all docs, infer the style guide and glossary from'));
  console.log(dim('   existing docs, define audiences, and map each doc to the code it covers'));
  console.log(dim('   in coverage/MAP.md. Finish by running `docarg check` and fixing what it'));
  console.log(dim('   reports."'));
  return 0;
}
