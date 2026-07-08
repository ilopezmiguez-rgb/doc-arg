import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { writeScaffold, installAnchors } from '../src/scaffold.js';
import { DEFAULT_CONFIG } from '../src/config.js';
import { buildContext } from '../src/context.js';
import { runCheckers } from '../src/checkers/index.js';

let root;

function write(rel, content) {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

before(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'docarg-test-'));
  const config = { ...DEFAULT_CONFIG, docsGlobs: ['README.md', 'docs/**/*.md'] };
  writeScaffold(root, config);
  installAnchors(root, config.memoryDir);

  write('src/auth/login.js', 'export const login = () => {};\n');
  write('README.md', '# Project\n\nSee the [guide](docs/guide.md).\n');
  write(
    'docs/guide.md',
    [
      '# Guide',
      '',
      '## Install',
      '',
      'See [missing](missing.md) and [setup](other.md#setupp).',
      'Configure your e-mail address.',
      '',
      'TODO: finish this section',
      '',
      '```js',
      '// TODO in code samples is fine',
      'const x = 1; // [link](not-flagged.md)',
      '```',
    ].join('\n')
  );
  write('docs/other.md', '# Other\n\n## Setup\n\nDone.\n');

  // Populate glossary with a real row.
  const glossary = path.join(root, 'docmemory/context/glossary.md');
  fs.writeFileSync(
    glossary,
    fs.readFileSync(glossary, 'utf8').replace(
      '| Term | Avoid | Definition |\n|------|-------|------------|\n',
      '| Term | Avoid | Definition |\n|------|-------|------------|\n| email | e-mail | An email address. |\n'
    )
  );

  // Map a doc to real code and add a row pointing at a missing doc.
  const map = path.join(root, 'docmemory/coverage/MAP.md');
  fs.writeFileSync(
    map,
    fs.readFileSync(map, 'utf8').replace(
      '| Doc | Covers | Audience | Notes |\n|-----|--------|----------|-------|\n',
      '| Doc | Covers | Audience | Notes |\n|-----|--------|----------|-------|\n' +
        '| docs/guide.md | src/auth/** | users | |\n' +
        '| docs/ghost.md | src/nothing/** | users | |\n'
    )
  );

  // A playbook not listed in INDEX.md.
  write('docmemory/playbooks/release-notes.md', '---\ntype: playbook\n---\n# Release notes\n');

  // A memory file with a broken frontmatter edge.
  write('docmemory/context/extra.md', '---\ntype: context\nroutes:\n  - docs/nope.md\n---\n# Extra\n');
});

after(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

function issuesFor(result, checker) {
  return result.issues.filter((i) => i.checker === checker);
}

test('checkers detect seeded drift', () => {
  const ctx = buildContext(root);
  const result = runCheckers(ctx);

  const brokenLinks = issuesFor(result, 'broken-link');
  assert.ok(brokenLinks.some((i) => i.file === 'docs/guide.md' && i.message.includes('missing.md')));
  assert.ok(!brokenLinks.some((i) => i.message.includes('not-flagged.md')), 'links in code fences ignored');

  assert.ok(issuesFor(result, 'anchor').some((i) => i.message.includes('#setupp')));

  const glossary = issuesFor(result, 'glossary');
  assert.ok(glossary.some((i) => i.file === 'docs/guide.md' && i.message.includes('e-mail')));

  const todos = issuesFor(result, 'todo-marker');
  assert.ok(todos.some((i) => i.file === 'docs/guide.md'));

  assert.ok(issuesFor(result, 'index-sync').some((i) => i.message.includes('release-notes.md')));

  const mapSync = issuesFor(result, 'map-sync');
  assert.ok(mapSync.some((i) => i.message.includes('docs/ghost.md')));
  assert.ok(mapSync.some((i) => i.message.includes('src/nothing/**')));
  assert.ok(!mapSync.some((i) => i.message.includes('src/auth/**')), 'valid glob not flagged');

  assert.ok(issuesFor(result, 'edges').some((i) => i.file === 'docmemory/context/extra.md'));

  assert.ok(issuesFor(result, 'router').some((i) => i.file === 'docmemory/context/extra.md'));

  // docs/other.md is in neither inventory nor MAP.
  assert.ok(issuesFor(result, 'coverage').some((i) => i.file === 'docs/other.md'));

  // Anchored AGENTS.md exists, so tool-config is quiet.
  assert.equal(issuesFor(result, 'tool-config').length, 0);

  assert.ok(result.score < 100);
  assert.ok(result.score >= 0);
});

test('clean scaffold reaches full score once TODOs are resolved', () => {
  const clean = fs.mkdtempSync(path.join(os.tmpdir(), 'docarg-clean-'));
  try {
    writeScaffold(clean, { ...DEFAULT_CONFIG, docsGlobs: ['README.md'] });
    installAnchors(clean, DEFAULT_CONFIG.memoryDir);
    // Resolve the scaffold's TODO(agent) markers.
    for (const dirent of fs.readdirSync(clean, { recursive: true })) {
      const abs = path.join(clean, String(dirent));
      if (!abs.endsWith('.md') || !fs.statSync(abs).isFile()) continue;
      fs.writeFileSync(abs, fs.readFileSync(abs, 'utf8').replace(/^> TODO\(agent\)[\s\S]*?$/gm, ''));
    }
    fs.writeFileSync(path.join(clean, 'README.md'), '# Clean\n');
    const inv = path.join(clean, 'docmemory/context/inventory.md');
    fs.writeFileSync(
      inv,
      fs.readFileSync(inv, 'utf8') + '\n| README.md | Overview | everyone | current |\n'
    );

    const result = runCheckers(buildContext(clean));
    const unexpected = result.issues.filter((i) => i.checker !== 'staleness');
    assert.deepEqual(unexpected, []);
  } finally {
    fs.rmSync(clean, { recursive: true, force: true });
  }
});
