import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractLinks,
  slugSet,
  parseFrontmatter,
  parseTables,
  stripCode,
  cellPath,
} from '../src/util/md.js';
import { globToRegex, matchGlob } from '../src/util/fsx.js';
import { resolveLink } from '../src/checkers/shared.js';

test('extractLinks finds inline links, images, and reference definitions', () => {
  const md = [
    'See [guide](docs/guide.md) and ![img](assets/a.png "title").',
    '',
    '[ref]: ./other.md',
    '',
    '```',
    '[not a link](in-code.md)',
    '```',
  ].join('\n');
  const urls = extractLinks(md).map((l) => l.url);
  assert.deepEqual(urls.sort(), ['./other.md', 'assets/a.png', 'docs/guide.md']);
});

test('extractLinks reports 1-based line numbers', () => {
  const links = extractLinks('a\nb [x](t.md)\n');
  assert.equal(links[0].line, 2);
});

test('slugSet handles duplicates and punctuation like GitHub', () => {
  const slugs = slugSet('# Getting Started!\n## Getting Started!\n## API & CLI\n');
  assert.ok(slugs.has('getting-started'));
  assert.ok(slugs.has('getting-started-1'));
  assert.ok(slugs.has('api--cli'));
});

test('parseFrontmatter reads scalars and lists', () => {
  const { data, body } = parseFrontmatter('---\ntype: context\nroutes:\n  - a.md\n  - b.md\n---\nbody\n');
  assert.equal(data.type, 'context');
  assert.deepEqual(data.routes, ['a.md', 'b.md']);
  assert.equal(body, 'body\n');
});

test('parseTables extracts header, rows, and line numbers', () => {
  const md = 'x\n| Doc | Covers |\n|-----|--------|\n| a.md | src/** |\n';
  const tables = parseTables(md);
  assert.equal(tables.length, 1);
  assert.deepEqual(tables[0].header, ['Doc', 'Covers']);
  assert.deepEqual(tables[0].rows[0].cells, ['a.md', 'src/**']);
  assert.equal(tables[0].rows[0].line, 4);
});

test('cellPath unwraps markdown links and backticks', () => {
  assert.equal(cellPath('[guide](docs/guide.md)'), 'docs/guide.md');
  assert.equal(cellPath('`docs/guide.md`'), 'docs/guide.md');
});

test('stripCode preserves line numbers', () => {
  const md = 'a\n```\nTODO\n```\nb';
  assert.equal(stripCode(md).split('\n').length, md.split('\n').length);
  assert.ok(!stripCode(md).includes('TODO'));
});

test('glob matching', () => {
  assert.ok(matchGlob('docs/a/b.md', 'docs/**/*.md'));
  assert.ok(matchGlob('docs/b.md', 'docs/**/*.md'));
  assert.ok(matchGlob('README.md', 'README.md'));
  assert.ok(!matchGlob('src/a.js', 'docs/**/*.md'));
  assert.ok(matchGlob('src/deep/x.js', 'src/**'));
  assert.ok(!matchGlob('srcx/x.js', 'src/**'));
  assert.ok(globToRegex('*.md').test('a.md'));
  assert.ok(!globToRegex('*.md').test('a/b.md'));
});

test('resolveLink resolves relative and root-absolute targets', () => {
  assert.equal(resolveLink('docs/a/b.md', '../c.md'), 'docs/c.md');
  assert.equal(resolveLink('docs/a/b.md', 'd.md'), 'docs/a/d.md');
  assert.equal(resolveLink('docs/a/b.md', '/src/x.js'), 'src/x.js');
});
