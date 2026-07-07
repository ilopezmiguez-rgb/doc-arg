import fs from 'node:fs';
import path from 'node:path';
import { buildContext } from '../context.js';
import { matchGlob } from '../util/fsx.js';
import { green, yellow, dim } from '../util/term.js';

export function map(root, args, flags) {
  const [doc, covers] = args;
  if (!doc || !covers) {
    console.error('usage: docmex map <doc-path> <code-glob>[,glob…] [--audience a] [--notes "…"]');
    return 1;
  }

  const ctx = buildContext(root);
  const mapFile = path.join(root, ctx.memoryDir, 'coverage', 'MAP.md');
  if (!fs.existsSync(mapFile)) {
    console.error(`${ctx.memoryDir}/coverage/MAP.md not found — run \`docmex setup\` first.`);
    return 1;
  }

  if (!ctx.exists(doc)) {
    console.log(`${yellow('⚠')} doc does not exist yet: ${doc} ${dim('(mapping it anyway)')}`);
  }
  for (const glob of covers.split(',').map((g) => g.trim())) {
    if (!ctx.allFiles.some((f) => matchGlob(f, glob))) {
      console.log(`${yellow('⚠')} covers glob matches no files: ${glob}`);
    }
  }

  const row = `| ${doc} | ${covers} | ${flags.audience ?? ''} | ${flags.notes ?? ''} |`;
  const content = fs.readFileSync(mapFile, 'utf8');
  fs.writeFileSync(mapFile, insertRow(content, row));
  console.log(`${green('✓')} mapped ${doc} → ${covers}`);
  return 0;
}

/** Insert a row at the end of the Doc/Covers table (not at end of file). */
function insertRow(content, row) {
  const lines = content.split('\n');
  for (let i = 0; i < lines.length - 1; i++) {
    const isHeader = /doc/i.test(lines[i]) && /cover/i.test(lines[i]) && lines[i].includes('|');
    const isSep = /^[\s|:-]+$/.test(lines[i + 1]) && lines[i + 1].includes('-');
    if (!isHeader || !isSep) continue;
    let end = i + 2;
    while (end < lines.length && lines[end].includes('|')) end++;
    lines.splice(end, 0, row);
    return lines.join('\n');
  }
  // No table found — append one.
  return content.replace(/\n*$/, '\n\n') + `| Doc | Covers | Audience | Notes |\n|-----|--------|----------|-------|\n${row}\n`;
}
