import { execFileSync } from 'node:child_process';

export function makeGit(root) {
  let available = false;
  try {
    execFileSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: root, stdio: 'pipe' });
    available = true;
  } catch {
    // not a repo or git missing
  }

  function out(args) {
    try {
      return execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
        .toString()
        .trim();
    } catch {
      return null;
    }
  }

  return {
    available,

    /** ISO date of the last commit touching a file, or null if untracked. */
    lastCommitISO(file) {
      const r = out(['log', '-1', '--format=%cI', '--', file]);
      return r || null;
    },

    /** Number of commits since an ISO date touching a glob pathspec. */
    countCommitsSince(iso, glob) {
      const r = out(['rev-list', '--count', `--since=${iso}`, 'HEAD', '--', `:(glob)${glob}`]);
      return r === null ? 0 : parseInt(r, 10) || 0;
    },
  };
}
