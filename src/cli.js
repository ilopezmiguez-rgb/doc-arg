import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setup } from './commands/setup.js';
import { check } from './commands/check.js';
import { sync } from './commands/sync.js';
import { log } from './commands/log.js';
import { timeline } from './commands/timeline.js';
import { doctor } from './commands/doctor.js';
import { map } from './commands/map.js';
import { bold, dim } from './util/term.js';

const HELP = `${bold('docarg')} — persistent documentation memory for AI coding agents

usage: docarg <command> [options]

  setup                 scaffold docmemory/ + .docarg/, anchor agent configs
  check                 run drift checkers, print a scored report
                          --json  --all  --fail-under <n>
  sync                  write an agent-ready fix plan to .docarg/SYNC.md
  log "<message>"       append an event
                          --type note|decision|ruling|gap|todo
  timeline              show recent events   (-n <count>, --type <t>)
  map <doc> <glob>      register doc↔code coverage in coverage/MAP.md
                          --audience <a>  --notes "<n>"
  doctor                scaffold health summary
  help                  this message

Run inside the project you want documented. Config: .docarg/config.json
`;

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('-')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else if (a.startsWith('-') && a.length > 1 && !/^-\d/.test(a)) {
      flags[a.slice(1)] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('-') ? argv[++i] : true;
    } else {
      positional.push(a);
    }
  }
  return { positional, flags };
}

export async function main(argv) {
  const { positional, flags } = parseArgs(argv);
  const [command, ...args] = positional;
  const root = process.cwd();

  // Boolean-only flags can swallow the next positional; `check --json foo`
  // is not a real usage, so simple greedy parsing is acceptable here.
  if (flags.json === 'true') flags.json = true;

  switch (command) {
    case 'setup':
      return setup(root, flags);
    case 'check':
      return check(root, normalizeBooleans(flags, ['json', 'all']));
    case 'sync':
      return sync(root, flags);
    case 'log':
      return log(root, args, flags);
    case 'timeline':
      return timeline(root, flags);
    case 'map':
      return map(root, args, flags);
    case 'doctor':
      return doctor(root);
    case 'version':
    case '--version':
      console.log(version());
      return 0;
    case 'help':
    case undefined:
      console.log(HELP);
      return command ? 0 : 1;
    default:
      console.error(`unknown command: ${command}`);
      console.log(dim('run `docarg help` for usage'));
      return 1;
  }
}

function normalizeBooleans(flags, keys) {
  for (const k of keys) {
    if (typeof flags[k] === 'string') flags[k] = flags[k] !== 'false';
  }
  return flags;
}

function version() {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf8')
  );
  return pkg.version;
}
