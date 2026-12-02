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
  "plant": "fern",
  "drama": "drama queen",
  "care": { "water": "weekly" }
}
```

If no input file is present the entrypoint reads piped stdin; when stdin is a
TTY it emits an empty transcript and exits 0 (never throws ENOENT).

## Output

- `/output/result.json` — scenario echo, verdict and sha256 of the input.
- `/output/verdict.txt` — the single-line verdict.
- `/output/sha256.txt` — sha256 of the raw input.
