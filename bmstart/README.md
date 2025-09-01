# BMAD Parallel Search — Starter Bundle (Wrapped)

**One command:**

```bash
make run TOPIC="YOUR TOPIC" BMAD_REPO="https://github.com/your-org/bmad.git"
```

Or interactively:

```bash
make prompt
```

## What it does
- Clones BMAD (non-fatal if URL is wrong)
- Creates a Python venv and installs free deps
- Writes **PRD** and **SOP** to `docs/`
- Runs **parallel web search & fetch**
- Produces:
  - `research/report.md`
  - `research/pages/*.md`
  - `research/meta/search_results.json`
  - `research/meta/ledger.json`

## Tuning
- Concurrency: `BMAD_CONCURRENCY=30 make run TOPIC="..."`
- Max sources: edit the last line in `bmad_quickstart.sh` (default 40).
