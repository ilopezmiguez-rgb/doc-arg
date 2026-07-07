# doc-mex

**Persistent documentation memory for AI coding agents.**

AI agents forget everything about your docs between sessions: the voice, the
terminology rulings, who each doc is for, which doc covers which code. So every
session they restyle, re-decide, and quietly let the docs drift away from the
codebase.

doc-mex gives agents a small, navigable memory about your *documentation* —
the same idea as [mex](https://github.com/mex-memory/mex) gives them for
system architecture — plus drift checkers that catch docs going stale before
your readers do.

Zero dependencies. Node ≥ 18.

## Quickstart

```bash
cd your-project
npx doc-mex setup     # or: npm i -g doc-mex && docmex setup
```

Then hand your agent the prompt that `setup` prints — it populates the memory
by reading your existing docs. From then on, agents read `docmemory/ROUTER.md`
first (via the anchor block in `CLAUDE.md` / `AGENTS.md`) and load only what
their task needs.

```bash
docmex check          # scored drift report (100 down: −10 error, −3 warning, −1 info)
docmex sync           # writes an agent-ready fix plan to .docmex/SYNC.md
```

## What setup creates

```
.docmex/
├── config.json            docs globs, staleness thresholds, mustDocument globs
└── events/log.jsonl       append-only editorial event log

docmemory/
├── ROUTER.md              task → files routing table; GROW step at the bottom
├── context/
│   ├── inventory.md       every doc: purpose, audience, status
│   ├── style.md           voice, formatting, code-sample conventions
│   ├── glossary.md        canonical terms + variants to avoid
│   ├── audiences.md       who reads the docs and what they need
│   └── structure.md       where docs live; where new ones go
├── playbooks/
│   └── INDEX.md           repeatable doc tasks (new endpoint, release notes, …)
└── coverage/
    └── MAP.md             doc ↔ code mapping that drives staleness & coverage

CLAUDE.md / AGENTS.md      small anchor block pointing agents at the router
```

The scaffold ships full of `TODO(agent)` markers. That is deliberate: the
`todo-marker` checker keeps the score low until an agent has actually
populated the memory from your real docs.

## The loop

1. **Route** — the anchor sends the agent to `ROUTER.md`; it loads only the
   context files its task needs (style + glossary for edits, structure +
   inventory for new docs, MAP for code changes).
2. **Work** — the agent writes docs that match the recorded voice,
   terminology, and audience instead of re-inventing them.
3. **GROW** — after meaningful work it updates the map/inventory, captures
   repeatable tasks as playbooks, and logs rulings (`docmex log --type ruling
   'we spell it "email"'`).
4. **Verify** — `docmex check` scores the result; `docmex sync` turns the
   issues into a checklist the agent works through.

## Checkers

| Checker | Catches | Severity |
|---------|---------|----------|
| `broken-link` | relative links to files that don't exist | error |
| `anchor` | `#fragments` pointing at missing headings (GitHub slug rules) | warning |
| `edges` | broken frontmatter `routes:`/`see:` targets in memory files | error |
| `index-sync` | playbooks missing from `playbooks/INDEX.md` | error |
| `map-sync` | MAP rows whose doc is gone or whose glob matches nothing | error/warning |
| `coverage` | docs absent from inventory/MAP; `mustDocument` code with no doc | info/warning |
| `staleness` | docs unchanged while N+ commits touched their covered code (git) | warning |
| `glossary` | "Avoid" variants from the glossary used in docs | warning |
| `todo-marker` | TODO/FIXME/TKTK/TBD/lorem ipsum outside code fences | warning |
| `router` | memory files unreachable from the router | warning |
| `tool-config` | agent config files missing the docmex anchor | warning |

Score: 100 − 10·errors − 3·warnings − 1·info, floored at 0. `check` exits
non-zero on any error or when the score is below `failUnder` (config) or
`--fail-under <n>`, so it slots straight into CI.

## Commands

```bash
docmex setup                     # scaffold; never overwrites, --force fills gaps
docmex check [--json] [--all] [--fail-under <n>]
docmex sync                      # fix plan → .docmex/SYNC.md
docmex log [--type note|decision|ruling|gap|todo] "<message>"
docmex timeline [-n 20] [--type ruling]
docmex map <doc> <glob>[,glob…] [--audience a] [--notes "…"]
docmex doctor                    # scaffold health summary
```

## Configuration (`.docmex/config.json`)

```jsonc
{
  "memoryDir": "docmemory",
  "docsGlobs": ["README.md", "docs/**/*.md"],   // what counts as documentation
  "mustDocument": ["src/api/**"],               // code that MUST appear in MAP.md
  "staleness": { "maxDays": 90, "maxCodeCommits": 25 },
  "failUnder": 0,                               // check exits 1 below this score
  "disabledCheckers": []                        // e.g. ["glossary"]
}
```

## How it relates to mex

[mex](https://github.com/mex-memory/mex) remembers how the *system* works —
architecture, stack, patterns, decisions. doc-mex remembers how the system is
*explained* — style, terminology, audiences, and which doc covers which code.
The scaffold shape (anchor → router → context/playbooks + event log + scored
drift checkers) is deliberately the same, so the two coexist in one repo
without stepping on each other (`docmemory/` vs `context/`+`patterns/`,
`.docmex/` vs `.mex/`).

Not yet ported from mex: `heartbeat`, `watch` (post-commit hook), and the MCP
server. The `--json` output of `check` is the integration point in the
meantime.

## License

MIT
