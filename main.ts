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
  return readFileSync(join(inputDir, 'input'), 'utf8');
}

function readdirSafe(dir: string): string | null {
  try {
    const names = readFileSync(join(dir, '.listing'), 'utf8').split('\n');
    return names[0] || null;
  } catch {
    return null;
  }
}

function parseScenario(raw: string): any {
  try {
    return JSON.parse(raw);
  } catch {
    return { text: raw };
  }
}

function asText(value: any, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (value == null) return fallback;
  if (Array.isArray(value)) return value.map((v) => asText(v)).join(' ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function sha256(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

function normalize(text: string): string {
  return text.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();
}

function dramaScore(text: string): number {
  const words = normalize(text).split(' ');
  const markers = [
    'drama', 'dramatic', 'melodrama', 'melodramatic', 'theatrics', 'theatrical',
    'overreact', 'overreaction', 'overreacts', 'crying', 'crocodile',
    'fuss', 'fussy', 'fiasco', 'spectacle', 'spectacular', 'scene',
    'scandal', 'scandalous', 'hysterical', 'hysteria', 'exaggerate',
    'exaggerated', 'exaggerating', 'dramatically', 'drama queen',
    'sobbing', 'wailing', 'flounce', 'flouncing', 'dramatics',
  ];
  let score = 0;
  for (const word of words) {
    const w = word.replace(/[^a-z0-9]/g, '');
    if (!w) continue;
    if (markers.includes(w)) score += 2;
    if (w.startsWith('drama')) score += 1;
    if (w.startsWith('overreact')) score += 1;
    if (w.startsWith('exaggerat')) score += 1;
    if (w.startsWith('hysteric')) score += 1;
  }
  return score;
}

function houseplantScore(text: string): number {
  const words = normalize(text).split(' ');
  const markers = [
    'plant', 'plants', 'houseplant', 'houseplants', 'fern', 'ferns', 'ferny',
    'pot', 'pots', 'potting', 'soil', 'soil', 'watering', 'watered',
    'leaves', 'leaf', 'wilting', 'wilted', 'drooping', 'droop',
    'photosynthesis', 'chlorophyll', 'photosynthesize', 'photosynthesizing',
    'succulent', 'succulents', 'cactus', 'cacti', 'monstera', 'pothos',
    'fiddle', 'fig', 'rubber', 'plant', 'shovel', 'trowel', 'prune',
    'pruning', 'repot', 'repotting', 'blossom', 'bloom', 'blooming',
    'seedling', 'seedlings', 'sprout', 'sprouting', 'greenhouse',
    'botanical', 'botany', 'botanist', 'photosynthesizes',
  ];
  let score = 0;
  for (const word of words) {
    const w = word.replace(/[^a-z0-9]/g, '');
    if (!w) continue;
    if (markers.includes(w)) score += 2;
    if (w.startsWith('plant')) score += 1;
    if (w.startsWith('water')) score += 1;
    if (w.startsWith('leaf')) score += 1;
    if (w.startsWith('pot')) score += 1;
  }
  return score;
}

function verdictFor(scenario: any): { label: string; reason: string } {
  const text = asText(scenario.text ?? scenario.scenario ?? scenario.prompt ?? scenario.input ?? scenario);
  const drama = dramaScore(text);
  const plant = houseplantScore(text);
  const combined = drama * 2 + plant;
  if (combined >= 18) return { label: 'full_drama_queen', reason: 'strong drama and houseplant signals' };
  if (drama >= 8 && plant >= 4) return { label: 'drama_queen_houseplant', reason: 'drama and houseplant signals present' };
  if (drama >= 8) return { label: 'drama_queen', reason: 'drama signals dominate' };
  if (plant >= 8) return { label: 'houseplant', reason: 'houseplant signals dominate' };
  if (combined >= 4) return { label: 'mild', reason: 'weak signals' };
  return { label: 'none', reason: 'no relevant signals' };
}

function buildResult(scenario: any): any {
  const text = asText(scenario.text ?? scenario.scenario ?? scenario.prompt ?? scenario.input ?? scenario);
  const drama = dramaScore(text);
  const plant = houseplantScore(text);
  const verdict = verdictFor(scenario);
  return {
    verdict: verdict.label,
    reason: verdict.reason,
    drama_score: drama,
    houseplant_score: plant,
    input_sha256: sha256(text),
  };
}

function main(): void {
  const raw = readInput();
  const scenario = parseScenario(raw);
  const result = buildResult(scenario);
  const payload = JSON.stringify(result, null, 2) + '\n';
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'result.json'), payload, 'utf8');
  writeFileSync(join(outputDir, 'verdict.txt'), result.verdict + '\n', 'utf8');
}

main();
