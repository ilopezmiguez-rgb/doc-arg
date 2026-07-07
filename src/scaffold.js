import fs from 'node:fs';
import path from 'node:path';
import { ensureDir } from './util/fsx.js';
import { DOCMEX_DIR } from './config.js';

export const ANCHOR_START = '<!-- docmex:start -->';
export const ANCHOR_END = '<!-- docmex:end -->';

export function anchorBlock(memoryDir) {
  return `${ANCHOR_START}
## Documentation memory (docmex)

This project uses docmex for persistent documentation memory.

- Before writing or editing any documentation, read \`${memoryDir}/ROUTER.md\`
  and load only the files it routes you to for your task.
- After meaningful documentation work, follow the GROW step at the bottom of
  the router, then run \`docmex check\` and fix what it reports.
- Record editorial decisions and discovered gaps with \`docmex log\`.
${ANCHOR_END}`;
}

export function templates(memoryDir) {
  return {
    [`${memoryDir}/ROUTER.md`]: `---
type: router
---
# Documentation Router

Read this first. Load only what the task needs — do not read every file here.

| Task | Read |
|------|------|
| Write or edit any doc | [style.md](context/style.md), [glossary.md](context/glossary.md) |
| Add a new doc or decide where it lives | [structure.md](context/structure.md), [inventory.md](context/inventory.md) |
| Document a code or API change | [MAP.md](../${memoryDir}/coverage/MAP.md), then the mapped doc |
| Write for a specific reader | [audiences.md](context/audiences.md) |
| Repeatable doc task (release notes, new endpoint, …) | [INDEX.md](playbooks/INDEX.md) |
| Find what is undocumented | run \`docmex check\`, see the coverage section |

## GROW — after meaningful documentation work

1. **Map** — update \`coverage/MAP.md\` if doc↔code coverage changed (\`docmex map <doc> <glob>\`).
2. **Inventory** — update \`context/inventory.md\` if docs were added, moved, or deleted.
3. **Capture** — if you performed a repeatable task, add a playbook and list it in \`playbooks/INDEX.md\`.
4. **Log** — record editorial decisions or gaps: \`docmex log --type ruling "..."\`.
5. **Verify** — run \`docmex check\` and fix what it reports.
`,

    [`${memoryDir}/context/inventory.md`]: `---
type: context
---
# Documentation Inventory

Every doc in this project, what it is for, and who it serves.
Keep this table in sync with reality — the \`coverage\` checker flags docs
missing from here.

| Doc | Purpose | Audience | Status |
|-----|---------|----------|--------|

> TODO(agent): populate this table by walking the docs globs in
> \`.docmex/config.json\`. One row per doc. Status is one of:
> current, needs-review, stale, draft.
`,

    [`${memoryDir}/context/style.md`]: `---
type: context
---
# Style & Voice

The rules every doc in this project follows. When editing docs, match these —
when you notice an undocumented convention, add it here.

## Voice and tone

> TODO(agent): infer from existing docs — e.g. second person ("you"), present
> tense, active voice, sentence-case headings.

## Formatting

> TODO(agent): heading depth limits, line-length or wrapping policy,
> admonition style, table vs list preferences.

## Code samples

> TODO(agent): which languages get fences, whether samples must be runnable,
> how placeholders are written (e.g. \`<YOUR_API_KEY>\`), prompt/output markers.

## Naming and links

> TODO(agent): how docs reference files, symbols, and each other
> (relative links, backticks around paths, etc.).
`,

    [`${memoryDir}/context/glossary.md`]: `---
type: context
---
# Glossary

Canonical terminology. The \`glossary\` checker flags any "Avoid" variant it
finds in the docs, so keep variants comma-separated and exact.

| Term | Avoid | Definition |
|------|-------|------------|

> TODO(agent): add one row per product/domain term with a canonical spelling.
> Example: \`| email | e-mail, E-Mail | ... |\`. Only list variants that are
> actually wrong — the checker treats every "Avoid" entry as a violation.
`,

    [`${memoryDir}/context/audiences.md`]: `---
type: context
---
# Audiences

Who reads these docs and what each reader needs. Match doc depth and
vocabulary to the audience of the doc you are editing (see inventory.md).

| Audience | Who they are | What they need | Entry points |
|----------|--------------|----------------|--------------|

> TODO(agent): populate — e.g. end users, API consumers, contributors,
> operators. Entry points are the docs each audience starts from.
`,

    [`${memoryDir}/context/structure.md`]: `---
type: context
---
# Structure

Where documentation lives and how to decide where a new doc goes.

## Layout

> TODO(agent): describe the docs tree — what each directory holds, file
> naming conventions, and any generated-vs-authored split.

## Placement rules

> TODO(agent): decision rules for new docs, e.g. "task guides go in
> docs/guides/, reference material in docs/reference/, one page per concept".

## Non-docs

> TODO(agent): list markdown that is NOT documentation (changelogs, ADRs,
> templates) so agents do not restyle or inventory it.
`,

    [`${memoryDir}/playbooks/INDEX.md`]: `---
type: index
---
# Playbooks

Repeatable documentation tasks, captured once so they are done the same way
every time. The \`index-sync\` checker keeps this table in sync with the files
in this directory.

| Playbook | When to use |
|----------|-------------|

> TODO(agent): when you perform a doc task you expect to repeat (documenting a
> new endpoint, writing release notes, deprecating a feature), capture it as a
> playbook file here: goal, steps, gotchas, and how to verify the result.
`,

    [`${memoryDir}/coverage/MAP.md`]: `---
type: coverage
---
# Coverage Map

Which docs cover which parts of the codebase. This drives the \`staleness\`
checker (code changed but its doc did not) and the \`coverage\` checker
(code with no doc at all). Add rows with \`docmex map <doc> <code-glob>\`.

"Covers" is one or more comma-separated globs over source paths.

| Doc | Covers | Audience | Notes |
|-----|--------|----------|-------|

> TODO(agent): map every substantial doc to the code it describes. Docs that
> describe no code (e.g. a philosophy page) can be omitted — list them in
> inventory.md only.
`,
  };
}

/**
 * Write the scaffold into root. Never overwrites existing files.
 * Returns { created: string[], skipped: string[] }.
 */
export function writeScaffold(root, config) {
  const created = [];
  const skipped = [];

  const write = (rel, content) => {
    const abs = path.join(root, rel);
    if (fs.existsSync(abs)) {
      skipped.push(rel);
      return;
    }
    ensureDir(path.dirname(abs));
    fs.writeFileSync(abs, content);
    created.push(rel);
  };

  write(
    path.join(DOCMEX_DIR, 'config.json'),
    JSON.stringify(config, null, 2) + '\n'
  );
  write(path.join(DOCMEX_DIR, 'events', 'log.jsonl'), '');

  for (const [rel, content] of Object.entries(templates(config.memoryDir))) {
    write(rel, content);
  }

  return { created, skipped };
}

export const TOOL_CONFIGS = [
  'CLAUDE.md',
  'AGENTS.md',
  '.cursorrules',
  '.windsurfrules',
  '.github/copilot-instructions.md',
];

/**
 * Append the anchor block to existing agent config files; create AGENTS.md
 * if none exist. Returns the list of files touched.
 */
export function installAnchors(root, memoryDir) {
  const block = anchorBlock(memoryDir);
  const existing = TOOL_CONFIGS.filter((f) => fs.existsSync(path.join(root, f)));
  const targets = existing.length ? existing : ['AGENTS.md'];
  const touched = [];

  for (const rel of targets) {
    const abs = path.join(root, rel);
    const current = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
    if (current.includes(ANCHOR_START)) continue;
    const next = current ? `${current.replace(/\n*$/, '\n\n')}${block}\n` : `${block}\n`;
    ensureDir(path.dirname(abs));
    fs.writeFileSync(abs, next);
    touched.push(rel);
  }
  return touched;
}
