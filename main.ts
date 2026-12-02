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
  // Fall back to concatenating every regular file in the input dir.
  const dir = inputDir;
  if (!existsSync(dir)) return '{}';
  const { readdirSync } = require('node:fs');
  const names = readdirSync(dir).sort();
  const parts: string[] = [];
  for (const name of names) {
    const full = join(dir, name);
    try {
      const st = require('node:fs').statSync(full);
      if (st.isFile()) parts.push(readFileSync(full, 'utf8'));
    } catch {
      /* skip unreadable entries */
    }
  }
  return parts.join('\n');
}

function parseAny(raw: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  try {
    return JSON.parse(trimmed);
  } catch {
    // Not JSON: treat the raw text as the scenario body.
    return { scenario: trimmed };
  }
}

function asString(v: unknown): string {
  if (typeof v === 'string') return v;
  if (v === null || v === undefined) return '';
  return String(v);
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function lower(text: string): string {
  return text.toLowerCase();
}

function countWord(text: string, word: string): number {
  const re = new RegExp('\\b' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
  return (text.match(re) || []).length;
}

function dramaScore(text: string): number {
  const hay = lower(text);
  const markers = [
    'drama queen', 'melodrama', 'overreact', 'overreacting', 'catastrophe',
    'tragedy', 'dramatic', 'dramatics', 'hysterical', 'melodramatic',
    'fuss', 'furious', 'rage', 'outrage', 'drama', 'dramatic',
  ];
  let score = 0;
  for (const m of markers) score += countWord(hay, m) * 2;
  // Exclamation marks and capitalisation spikes add to the drama.
  score += (text.match(/!/g) || []).length;
  const caps = (text.match(/[A-Z]{3,}/g) || []).length;
  score += caps;
  return score;
}

function plantMentioned(text: string): boolean {
  const hay = lower(text);
  const plants = [
    'houseplant', 'house plant', 'plant', 'fern', 'succulent', 'cactus',
    'monstera', 'pothos', 'fiddle', 'fern', 'leaf', 'leaves', 'pot',
    'soil', 'watering', 'water', 'wilting', 'wilt', 'droop', 'drooping',
  ];
  return plants.some((p) => hay.includes(p));
}

function verdictFor(input: unknown): { verdict: string; reason: string } {
  const text = asString((input as any)?.scenario ?? (input as any)?.text ?? (input as any)?.description ?? input);
  const drama = dramaScore(text);
  const plant = plantMentioned(text);

  if (drama === 0 && !plant) {
    return { verdict: 'CALM', reason: 'no drama markers and no plant reference detected' };
  }
  if (drama >= 12 && plant) {
    return { verdict: 'DRAMA_QUEEN', reason: `drama score ${drama} with a houseplant in play` };
  }
  if (drama >= 12) {
    return { verdict: 'DRAMA_QUEEN', reason: `drama score ${drama} exceeds the threshold` };
  }
  if (plant && drama > 0) {
    return { verdict: 'MILD_DRAMA', reason: `plant present with drama score ${drama}` };
  }
  if (plant) {
    return { verdict: 'PLANT_CALM', reason: 'houseplant mentioned, no drama markers' };
  }
  return { verdict: 'MILD_DRAMA', reason: `drama score ${drama} below the queen threshold` };
}

function main(): void {
  const raw = readInput();
  const input = parseAny(raw);
  const result = verdictFor(input);

  mkdirSync(outputDir, { recursive: true });

  const payload = {
    verdict: result.verdict,
    reason: result.reason,
    input_sha256: createHash('sha256').update(raw).digest('hex'),
    generated_by: 'drama-queen-houseplant',
  };

  writeFileSync(join(outputDir, 'result.json'), JSON.stringify(payload, null, 2) + '\n', 'utf8');
  writeFileSync(join(outputDir, 'verdict.txt'), result.verdict + '\n', 'utf8');
}

main();
