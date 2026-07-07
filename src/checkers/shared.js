import path from 'node:path';
import { parseTables, cellPath } from '../util/md.js';

export const EXTERNAL_RE = /^(https?:|mailto:|tel:|data:|#|\{)/i;

export function isExternal(url) {
  return EXTERNAL_RE.test(url) || url.includes('://');
}

/** Resolve a relative markdown link target to a root-relative path. */
export function resolveLink(fromFile, target) {
  const clean = decodeURIComponent(target).replace(/[?].*$/, '');
  if (clean.startsWith('/')) return path.posix.normalize(clean.slice(1));
  return path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), clean));
}

export function mapPath(ctx) {
  return `${ctx.memoryDir}/coverage/MAP.md`;
}

export function glossaryPath(ctx) {
  return `${ctx.memoryDir}/context/glossary.md`;
}

export function inventoryPath(ctx) {
  return `${ctx.memoryDir}/context/inventory.md`;
}

function isPlaceholder(cell) {
  return !cell || cell.includes('<') || cell.includes('...');
}

/** Rows of the coverage map: { doc, covers: [globs], line }. */
export function parseMapRows(ctx) {
  const content = ctx.read(mapPath(ctx));
  if (content == null) return [];
  const rows = [];
  for (const table of parseTables(content)) {
    const header = table.header.map((h) => h.toLowerCase());
    const docCol = header.findIndex((h) => h.includes('doc'));
    const coversCol = header.findIndex((h) => h.includes('cover'));
    if (docCol === -1 || coversCol === -1) continue;
    for (const row of table.rows) {
      const doc = cellPath(row.cells[docCol] ?? '');
      const covers = (row.cells[coversCol] ?? '')
        .replace(/`/g, '')
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);
      if (isPlaceholder(doc)) continue;
      rows.push({ doc, covers, line: row.line });
    }
  }
  return rows;
}

/** Rows of the glossary: { term, avoid: [variants], line }. */
export function parseGlossaryRows(ctx) {
  const content = ctx.read(glossaryPath(ctx));
  if (content == null) return [];
  const rows = [];
  for (const table of parseTables(content)) {
    const header = table.header.map((h) => h.toLowerCase());
    const termCol = header.findIndex((h) => h.includes('term'));
    const avoidCol = header.findIndex((h) => h.includes('avoid'));
    if (termCol === -1 || avoidCol === -1) continue;
    for (const row of table.rows) {
      const term = (row.cells[termCol] ?? '').replace(/`/g, '').trim();
      const avoid = (row.cells[avoidCol] ?? '')
        .replace(/`/g, '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      if (isPlaceholder(term) || !avoid.length) continue;
      rows.push({ term, avoid, line: row.line });
    }
  }
  return rows;
}
