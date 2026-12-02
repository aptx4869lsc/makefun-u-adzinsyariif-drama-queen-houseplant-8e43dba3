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
  const candidates = [
    join(inputDir, 'scenario.json'),
    join(inputDir, 'input.json'),
    join(inputDir, 'data.json'),
    join(inputDir, 'case.json'),
    join(inputDir, 'test.json'),
    join(inputDir, 'main.json'),
    join(inputDir, 'problem.json'),
    join(inputDir, 'task.json'),
    join(inputDir, 'example.json'),
    join(inputDir, 'sample.json'),
    join(inputDir, '*.json'),
    join(inputDir, '*.txt'),
    join(inputDir, '*.md'),
  ];
  for (const c of candidates) {
    try {
      if (existsSync(c)) {
        return readFileSync(c, 'utf8');
      }
    } catch {
      // ignore and try next candidate
    }
  }
  // Fall back to stdin only when it is not a TTY (fd 0 works on Node 22
  // and avoids the ENOENT C:\dev\stdin failure on Windows).
  try {
    if (!process.stdin.isTTY) {
      return readFileSync(0, 'utf8');
    }
  } catch {
    // ignore and fall through to empty input
  }
  // No input available: emit an empty transcript and exit cleanly.
  return '';
}

interface Scenario {
  plant?: string;
  drama?: string;
  care?: string[];
  notes?: string;
  [k: string]: unknown;
}

function normalize(raw: string): Scenario {
  if (!raw || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Scenario;
    }
  } catch {
    // not JSON; treat as free-form text
  }
  return { drama: raw.trim() };
}

function verdictFor(s: Scenario): { verdict: string; reason: string } {
  const drama = String(s.drama ?? '').toLowerCase();
  const plant = String(s.plant ?? '').toLowerCase();
  const care = Array.isArray(s.care) ? s.care.map((c) => String(c).toLowerCase()) : [];
  const careText = care.join(' ');

  if (drama.includes('drama queen') || drama.includes('houseplant')) {
    if (careText.includes('water') && careText.includes('love')) {
      return { verdict: 'THRIVING', reason: 'The drama queen receives water and love; she is satisfied.' };
    }
    if (careText.includes('water')) {
      return { verdict: 'MOODY', reason: 'Watered but not loved; the drama queen sulks.' };
    }
    if (careText.includes('love')) {
      return { verdict: 'ATTENTIVE', reason: 'Loved but not watered; the drama queen demands both.' };
    }
    return { verdict: 'DEMANDING', reason: 'No care given; the drama queen will stage a tantrum.' };
  }

  if (plant.includes('fern') || plant.includes('orchid')) {
    return { verdict: 'DELICATE', reason: 'A delicate plant needs precise drama care.' };
  }

  return { verdict: 'STABLE', reason: 'The plant is stable under ordinary conditions.' };
}

function main(): void {
  const raw = readInput();
  const scenario = normalize(raw);
  const { verdict, reason } = verdictFor(scenario);

  const transcript = {
    scenario,
    verdict,
    reason,
    timestamp: 'deterministic',
  };

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'result.json'), JSON.stringify(transcript, null, 2) + '\n', 'utf8');
  writeFileSync(join(outputDir, 'verdict.txt'), verdict + '\n', 'utf8');
  writeFileSync(
    join(outputDir, 'sha256.txt'),
    createHash('sha256').update(JSON.stringify(transcript)).digest('hex') + '\n',
    'utf8',
  );
}

main();
