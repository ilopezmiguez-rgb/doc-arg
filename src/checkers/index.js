import brokenLink from './broken-link.js';
import anchor from './anchor.js';
import edges from './edges.js';
import indexSync from './index-sync.js';
import mapSync from './map-sync.js';
import coverage from './coverage.js';
import staleness from './staleness.js';
import glossary from './glossary.js';
import todoMarker from './todo-marker.js';
import router from './router.js';
import toolConfig from './tool-config.js';

export const checkers = [
  brokenLink,
  anchor,
  edges,
  indexSync,
  mapSync,
  coverage,
  staleness,
  glossary,
  todoMarker,
  router,
  toolConfig,
];

const WEIGHTS = { error: 10, warning: 3, info: 1 };

export function runCheckers(ctx) {
  const enabled = checkers.filter((c) => !ctx.config.disabledCheckers.includes(c.id));
  const issues = [];
  for (const checker of enabled) {
    issues.push(...checker.run(ctx));
  }
  const counts = { error: 0, warning: 0, info: 0 };
  for (const issue of issues) counts[issue.severity]++;
  const score = Math.max(
    0,
    100 - counts.error * WEIGHTS.error - counts.warning * WEIGHTS.warning - counts.info * WEIGHTS.info
  );
  return { issues, counts, score, ran: enabled.map((c) => c.id) };
}
