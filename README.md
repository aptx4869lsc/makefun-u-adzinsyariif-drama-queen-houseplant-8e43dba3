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
  "plant": {
    "name": "Fernanda",
    "species": "Nephrolepis exaltata",
    "age_days": 420,
    "water_ml": 350,
    "light_hours": 8,
    "drama_level": 9,
    "temperature_c": 24,
    "humidity_pct": 65,
    "soil_ph": 6.5,
    "fertilizer_mg": 500,
    "leaves": 28,
    "flowers": 2,
    "pests": 1
  },
  "care": {
    "water_ml": 300,
    "light_hours": 7,
    "fertilizer_mg": 400,
    "temperature_c": 23,
    "humidity_pct": 60,
    "soil_ph": 6.4
  }
}
```

If no input file is found, the entrypoint reads piped stdin; if that is also
unavailable it produces an empty-input verdict and exits 0 (never ENOENT).

## Output

- `/output/result.json` — the verdict object.
- `/output/verdict.txt` — a human-readable verdict.
- `/output/sha256.txt` — sha256 of the result payload.
