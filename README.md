# Drama Queen Houseplant

Deterministic Node.js 22 entrypoint (`main.ts`) for the Drama Queen Houseplant
bounty. It reads a scenario from `/input` (or `MAKEFUN_INPUT_DIR`) and writes a
stable verdict to `/output/result.json`, `/output/verdict.txt` and
`/output/sha256.txt`. No network, no third-party dependencies, byte-identical
output for identical input.

## Input

A JSON object describing the houseplant and optional care plan, e.g.:

```json
{ "plant": "monstera", "drama_level": 7, "care": "attentive" }
```

If no input file is present, the entrypoint reads piped stdin; if stdin is a
TTY it produces an empty transcript and exits 0.

## Output

- `/output/result.json` — verdict plus its sha256
- `/output/verdict.txt` — human-readable verdict
- `/output/sha256.txt` — sha256 of the verdict text
