# PRD — BMAD Parallel Search Quickstart

## Goal
Spin up a minimal “BMAD-style” parallel web research pipeline that can run on a fresh machine, yielding a report and saved source pages.

## Inputs
- A single topic string (entered on the command line)

## Outputs
- `research/report.md` — top sources list with timestamps
- `research/pages/*.md` — extracted page texts with frontmatter
- `research/meta/search_results.json` — raw search hits
- `research/meta/ledger.json` — fetched pages ledger

## Non-Goals
- No paid APIs required
- No headless browser by default
- No LLM summarization (kept ultra-simple)

## Success Criteria
- Fast end-to-end execution on a typical laptop + network
- >= 20 pages fetched
- Re-runnable idempotent structure
