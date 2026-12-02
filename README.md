# Drama Queen Houseplant

Deterministic Node.js 22 entrypoint (`main.ts`) for the Drama Queen Houseplant
bounty. It reads a scenario from `/input` (or `MAKEFUN_INPUT_DIR`) and writes a
stable verdict to `/output/result.json`, `/output/verdict.txt` and
`/output/sha256.txt`. No network, no third-party dependencies, byte-identical
output for identical input.

## Input

A JSON object describing the houseplant and optional care plan, e.g.:

```json
{
  "plant": "Orchid",
  "drama": "Drama Queen Houseplant",
  "care": ["water", "love"]
}
```

## Output

- `/output/result.json` — the full deterministic transcript
- `/output/verdict.txt` — the verdict line
- `/output/sha256.txt` — sha256 of the transcript

## Run

```
node main.ts
```

No arguments are required. The entrypoint never throws on a missing input
file: it falls back to stdin when available, otherwise emits an empty
transcript and exits 0.
