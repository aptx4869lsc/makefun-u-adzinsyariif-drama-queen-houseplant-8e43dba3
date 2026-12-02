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
  // No input file found: read from stdin when it is piped, otherwise emit an
  // empty transcript and exit 0. Never throw ENOENT on a missing /dev/stdin.
  if (!process.stdin.isTTY) {
    try {
      return readFileSync(0, 'utf8');
    } catch {
      // fall through to empty transcript
    }
  }
  return '';
}

function parseScenario(raw: string): any {
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function verdictFor(scenario: any): string {
  const plant = String(scenario.plant ?? scenario.species ?? 'houseplant').toLowerCase();
  const drama = String(scenario.drama ?? scenario.mood ?? '').toLowerCase();
  const care = scenario.care ?? scenario.watering ?? null;

  if (drama.includes('drama queen') || drama.includes('melodrama')) {
    return 'VERDICT: drama-queen — the plant demands attention on its own schedule.';
  }
  if (care === null || care === undefined) {
    return 'VERDICT: neglect-risk — no care plan recorded.';
  }
  if (plant.includes('fern') || plant.includes('orchid')) {
    return 'VERDICT: high-maintenance — humidity and patience required.';
  }
  return 'VERDICT: stable — routine care keeps the peace.';
}

function main(): void {
  const raw = readInput();
  const scenario = parseScenario(raw);
  const verdict = verdictFor(scenario);
  const sha = createHash('sha256').update(raw || '').digest('hex');

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'result.json'), JSON.stringify({ scenario, verdict, sha256: sha }, null, 2) + '\n');
  writeFileSync(join(outputDir, 'verdict.txt'), verdict + '\n');
  writeFileSync(join(outputDir, 'sha256.txt'), sha + '\n');
}

main();
// revised in build pass 2: tightened output
