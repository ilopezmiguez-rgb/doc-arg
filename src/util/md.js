/** Blank out fenced blocks and inline code, preserving line numbers. */
export function stripCode(content) {
  return content
    .replace(/```[\s\S]*?(?:```|$)/g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/~~~[\s\S]*?(?:~~~|$)/g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/`[^`\n]*`/g, (m) => ' '.repeat(m.length));
}

export function lineOf(content, index) {
  let line = 1;
  for (let i = 0; i < index; i++) if (content[i] === '\n') line++;
  return line;
}

/** Inline links, images, and reference definitions with 1-based line numbers. */
export function extractLinks(content) {
  const clean = stripCode(content);
  const links = [];
  const inlineRe = /!?\[[^\]]*\]\(\s*<?([^)>\s]+)>?(?:\s+["'][^)]*["'])?\s*\)/g;
  let m;
  while ((m = inlineRe.exec(clean))) {
    links.push({ url: m[1], line: lineOf(clean, m.index) });
  }
  const refRe = /^\s{0,3}\[[^\]^]+\]:\s+(\S+)/gm;
  while ((m = refRe.exec(clean))) {
    links.push({ url: m[1].replace(/^</, '').replace(/>$/, ''), line: lineOf(clean, m.index) });
  }
  return links;
}

export function extractHeadings(content) {
  const headings = [];
  stripCode(content)
    .split('\n')
    .forEach((line, i) => {
      const m = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
      if (m) headings.push({ text: m[1].trim(), line: i + 1 });
    });
  return headings;
}

/** GitHub-style heading slug. */
export function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/ /g, '-');
}

/** All valid anchor slugs for a document, with GitHub duplicate suffixes. */
export function slugSet(content) {
  const seen = new Map();
  const set = new Set();
  for (const h of extractHeadings(content)) {
    const base = slugify(h.text);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    set.add(n === 0 ? base : `${base}-${n}`);
  }
  return set;
}

/** Parse minimal YAML frontmatter: scalars and one-level string lists. */
export function parseFrontmatter(content) {
  if (!content.startsWith('---\n')) return { data: {}, body: content };
  const end = content.indexOf('\n---', 4);
  if (end === -1) return { data: {}, body: content };
  const raw = content.slice(4, end);
  const nl = content.indexOf('\n', end + 1);
  const body = nl === -1 ? '' : content.slice(nl + 1);
  const data = {};
  let currentKey = null;
  for (const line of raw.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const item = line.match(/^\s+-\s+(.+)$/);
    if (item && currentKey) {
      if (!Array.isArray(data[currentKey])) data[currentKey] = [];
      data[currentKey].push(unquote(item[1].trim()));
      continue;
    }
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      data[currentKey] = kv[2] ? unquote(kv[2].trim()) : '';
    }
  }
  return { data, body };
}

function unquote(s) {
  const m = s.match(/^(['"])(.*)\1$/);
  return m ? m[2] : s;
}

/** Parse GitHub pipe tables into { header, rows: [{ cells, line }] }. */
export function parseTables(content) {
  const lines = content.split('\n');
  const tables = [];
  for (let i = 0; i < lines.length - 1; i++) {
    if (!lines[i].includes('|')) continue;
    const sep = lines[i + 1];
    if (!(/^[\s|:-]+$/.test(sep) && sep.includes('-') && sep.includes('|'))) continue;
    const header = splitRow(lines[i]);
    const rows = [];
    let j = i + 2;
    while (j < lines.length && lines[j].includes('|')) {
      rows.push({ cells: splitRow(lines[j]), line: j + 1 });
      j++;
    }
    tables.push({ header, rows, line: i + 1 });
    i = j;
  }
  return tables;
}

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map((c) => c.trim());
}

/** Extract a path from a table cell that may be a markdown link or backticked. */
export function cellPath(cell) {
  const link = cell.match(/\]\(([^)]+)\)/);
  return (link ? link[1] : cell).replace(/`/g, '').trim();
}
