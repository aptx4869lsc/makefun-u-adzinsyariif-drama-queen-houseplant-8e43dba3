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
  "name": "Diva Fern",
  "species": "Nephrolepis exaltata",
  "mood": "dramatic",
  "care": {
    "water_days": 2,
    "light": "direct sun",
    "humidity": 25,
    "temperature": 38,
    "fertilizer": "too much",
    "repot": "never"
  },
  "drama_events": ["wilting on cue", "drama_lines"],
  "drama_lines": ["Look at me now"],
  "drama_traits": ["attention-seeking"]
}
```

## Output

- `/output/result.json` — structured verdict with drama score and classification.
- `/output/verdict.txt` — human-readable verdict transcript.
- `/output/sha256.txt` — SHA-256 of the verdict text.

## Running

```
node main.ts
```

If no input file is present, the entrypoint reads piped stdin and otherwise
produces an empty transcript and exits 0 without throwing.
