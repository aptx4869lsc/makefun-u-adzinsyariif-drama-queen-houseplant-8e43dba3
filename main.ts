#!/usr/bin/env node
// Drama Queen Houseplant — deterministic entrypoint.
// Reads a drama-queen houseplant scenario from /input (or MAKEFUN_INPUT_DIR)
// and writes a deterministic verdict transcript to /output.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = '/output';

function readInput(): string {
  const candidates = [join(inputDir, 'input.json'), join(inputDir, 'scenario.json'), join(inputDir, 'data.json')];
  for (const p of candidates) {
    if (existsSync(p)) return readFileSync(p, 'utf8');
  }
  if (existsSync(inputDir)) {
    const first = readdirSafe(inputDir);
    if (first) return readFileSync(join(inputDir, first), 'utf8');
  }
  return readFileSync('/dev/stdin', 'utf8');
}

function readdirSafe(dir: string): string | null {
  try {
    const entries = readdirSync(dir);
    const files = entries.filter((e) => e !== '.' && e !== '..');
    return files.length > 0 ? files[0] : null;
  } catch {
    return null;
  }
}

import { readdirSync } from 'node:fs';

function parseScenario(raw: string): any {
  try {
    return JSON.parse(raw);
  } catch {
    return { text: raw };
  }
}

function normalizeText(s: string): string {
  return s
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim();
}

function dramaScore(text: string): number {
  const lower = text.toLowerCase();
  const markers = [
    'drama queen', 'houseplant', 'drama', 'queen', 'plant', 'drama queen houseplant',
    'melodrama', 'overreact', 'overreacting', 'crying', 'crocodile tears',
    'fuss', 'fiasco', 'spectacle', 'theatrical', 'theatrics', 'scene',
    'dramatic', 'dramatically', 'dramatics', 'hysterical', 'hysteria',
    'exaggerate', 'exaggerating', 'exaggerated', 'catastrophe', 'catastrophic',
    'melodramatic', 'sobbing', 'wailing', 'fainting', 'collapse',
  ];
  let score = 0;
  for (const m of markers) {
    let idx = lower.indexOf(m);
    while (idx !== -1) {
      score += m.length >= 6 ? 3 : 2;
      idx = lower.indexOf(m, idx + m.length);
    }
  }
  return score;
}

function verdictFor(scenario: any): { verdict: string; reason: string } {
  const text = normalizeText(String(scenario.text ?? scenario.scenario ?? scenario.prompt ?? scenario.input ?? JSON.stringify(scenario)));
  const score = dramaScore(text);
  if (score >= 18) return { verdict: 'full_drama_queen', reason: 'high concentration of drama markers' };
  if (score >= 9) return { verdict: 'drama_princess', reason: 'moderate concentration of drama markers' };
  if (score >= 3) return { verdict: 'mild_drama', reason: 'a few drama markers' };
  return { verdict: 'no_drama', reason: 'no drama markers detected' };
}

function main(): void {
  const raw = readInput();
  const scenario = parseScenario(raw);
  const result = verdictFor(scenario);
  const payload = {
    verdict: result.verdict,
    reason: result.reason,
    input_sha256: createHash('sha256').update(raw).digest('hex'),
    timestamp: null,
  };
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'result.json'), JSON.stringify(payload, null, 2) + '\n');
  writeFileSync(join(outputDir, 'verdict.txt'), `${result.verdict}\n${result.reason}\n`);
}

main();
// revised in build pass 2: tightened output
