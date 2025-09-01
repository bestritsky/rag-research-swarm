#!/usr/bin/env bash
set -euo pipefail

# Usage: ./bmad_quickstart.sh "your research topic" [BMAD_GIT_URL]
TOPIC="${1:-}"
BMAD_REPO="${2:-https://github.com/your-org/bmad.git}"

if [[ -z "$TOPIC" ]]; then
  echo "Usage: $0 \"<research topic>\" [BMAD_GIT_URL]" >&2
  exit 2
fi

WORKDIR="${PWD}"
echo "[info] Working in: $WORKDIR"

# Clone BMAD (optional URL). Non-fatal if it fails.
if [[ -n "${BMAD_REPO:-}" ]]; then
  echo "[info] Cloning BMAD from $BMAD_REPO (non-fatal if it fails)..."
  if git clone --depth=1 "$BMAD_REPO" bmad 2>/dev/null; then
    echo "[info] BMAD cloned to ${WORKDIR}/bmad"
  else
    echo "[warn] Could not clone BMAD repo; continuing anyway."
  fi
fi

# Python venv + deps (idempotent)
if [[ ! -d .venv ]]; then
  echo "[info] Creating Python venv ..."
  python3 -m venv .venv
fi
source .venv/bin/activate
python -m pip install --upgrade pip >/dev/null
pip install -q duckduckgo-search httpx trafilatura lxml >/dev/null

# Layout
mkdir -p docs research/pages research/meta scripts

# Write docs (idempotent overwrites)
cat > docs/PRD.md <<'PRD'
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
PRD

cat > docs/SOP.md <<'SOP'
# SOP — Runbook

1) Ensure git + Python 3.10+ are installed.
2) Run the quickstart:
   ```bash
   ./bmad_quickstart.sh "YOUR TOPIC"
   ```
3) Results:
   - `research/report.md` (open in editor)
   - All pages under `research/pages/`
4) Rerun with a new topic at any time.
SOP

# Write runner if missing/overwrite to keep consistent
cat > scripts/parallel_search.py <<'PY'
import os, sys, json, asyncio, hashlib, re, pathlib
from datetime import datetime, timezone
from urllib.parse import urlparse

# Lazy imports with install hints
def _ensure(module, pip_name=None):
    try:
        __import__(module)
    except ImportError:
        pip = pip_name or module
        print(f"[setup] Missing {module}. Please install with: pip install {pip}", file=sys.stderr)
        sys.exit(1)

_ensure("httpx")
_ensure("duckduckgo_search", "duckduckgo-search")
_ensure("trafilatura")

import httpx
from duckduckgo_search import DDGS
import trafilatura

BASE = pathlib.Path(os.environ.get("BMAD_OUT", "research")).resolve()
PAGES = BASE / "pages"
META = BASE / "meta"
for p in [BASE, PAGES, META]:
    p.mkdir(parents=True, exist_ok=True)

def slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9]+", "-", (text or "").strip())
    s = s.strip("-").lower()
    return s[:80] or "page"

def seed_queries(topic: str, k:int=12):
    patterns = [
        "{t} overview 2025",
        "latest developments in {t}",
        "{t} market size statistics 2024 2025",
        "{t} case studies",
        "{t} best practices",
        "how does {t} work",
        "{t} risks and challenges",
        "{t} tools and platforms",
        "{t} research papers 2024 2025",
        "{t} news last 60 days",
        "{t} pricing and costs",
        "{t} competitors and alternatives",
        "{t} regulation and compliance",
        "{t} future trends",
    ]
    qs = [p.format(t=topic) for p in patterns]
    return qs[:k]

async def fetch_page(client: httpx.AsyncClient, url: str, timeout=20):
    try:
        r = await client.get(url, timeout=timeout, follow_redirects=True, headers={"User-Agent":"Mozilla/5.0 BMAD/Quicksearch"})
        r.raise_for_status()
        html = r.text
        txt = trafilatura.extract(html, url=url, include_links=False, include_formatting=False) or ""
        return html, txt
    except Exception:
        return "", ""

async def main():
    if len(sys.argv) < 2:
        print("Usage: python scripts/parallel_search.py \"<topic>\" [max_sources]", file=sys.stderr)
        sys.exit(2)
    topic = sys.argv[1]
    max_sources = int(sys.argv[2]) if len(sys.argv) > 2 else 40

    # 1) seeds
    seeds = seed_queries(topic, k=12)
    (BASE/"seed_queries.json").write_text(json.dumps(seeds, indent=2), encoding="utf-8")

    # 2) search (DuckDuckGo) and collect results
    results = []
    for q in seeds:
        with DDGS() as ddgs:
            rs = list(ddgs.text(q, region="wt-wt", safesearch="Off", max_results=6))
            for r in rs:
                results.append({"query": q, "title": r.get("title"), "href": r.get("href"), "body": r.get("body")})
    # dedupe by href
    seen, deduped = set(), []
    for r in results:
        u = r["href"]
        if not u or u in seen:
            continue
        seen.add(u)
        deduped.append(r)
    deduped = deduped[:max_sources]
    (META/"search_results.json").write_text(json.dumps(deduped, indent=2), encoding="utf-8")

    # 3) fetch pages concurrently
    sem = asyncio.Semaphore(int(os.environ.get("BMAD_CONCURRENCY", "20")))
    out = []

    async def fetch_and_save(r):
        url = r["href"]
        async with sem:
            async with httpx.AsyncClient() as client:
                html, txt = await fetch_page(client, url)
        if not txt:
            return None
        title = r.get("title") or ""
        slug = slugify(f"{title}-{urlparse(url).netloc}")
        md_path = PAGES / f"{slug}.md"
        fm = {
            "title": title,
            "url": url,
            "fetched_at": datetime.now(timezone.utc).isoformat(),
            "query": r["query"]
        }
        # Minimal YAML frontmatter
        def _esc(v): 
            return str(v).replace('"','\"')
        md = "---\n" + "\n".join(f'{k}: \"{_esc(v)}\"' for k,v in fm.items()) + "\n---\n\n" + txt
        md_path.write_text(md, encoding="utf-8")
        return {"slug": slug, **fm, "chars": len(txt)}

    tasks = [fetch_and_save(r) for r in deduped]
    for i in range(0, len(tasks), 50):
        chunk = tasks[i:i+50]
        res = await asyncio.gather(*chunk)
        out.extend([x for x in res if x])

    (META/"ledger.json").write_text(json.dumps(out, indent=2), encoding="utf-8")

    # 4) naive synthesis
    top = sorted(out, key=lambda x: x["chars"], reverse=True)[:10]
    report = [f"# Parallel Research Report\n\n**Topic:** {topic}\n**Generated:** {datetime.now().astimezone().isoformat()}\n"]
    report.append("## Top Sources\n")
    for i, s in enumerate(top, 1):
        report.append(f"{i}. [{s['title']}]({s['url']}) — query: _{s['query']}_")
    report.append("\n## Notes\n- Quick first pass gathered in parallel.\n- Pages are saved under `research/pages/`.\n")
    (BASE/"report.md").write_text("\n".join(report), encoding="utf-8")
    print(f"[done] Saved {len(out)} pages; report at {BASE/'report.md'}")

if __name__ == "__main__":
    asyncio.run(main())
PY

# Execute
export BMAD_CONCURRENCY=${BMAD_CONCURRENCY:-20}
python scripts/parallel_search.py "$TOPIC" 40
echo "[ok] Done. Open research/report.md"
