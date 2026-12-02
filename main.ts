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
  // Fall back to the first *.json file found in the input directory.
  if (existsSync(inputDir)) {
    const entries = readdirSync(inputDir);
    for (const name of entries.sort()) {
      if (name.endsWith('.json')) return readFileSync(join(inputDir, name), 'utf8');
    }
  }
  return '{}';
}

function parseScenario(raw: string): any {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function asString(v: any, fallback = ''): string {
  if (typeof v === 'string') return v;
  if (v === null || v === undefined) return fallback;
  return String(v);
}

function asNumber(v: any, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function asArray(v: any): any[] {
  return Array.isArray(v) ? v : [];
}

function normalizeText(s: string): string {
  return s.normalize('NFKC').replace(/\s+/g, ' ').trim();
}

function sha256(s: string): string {
  return createHash('sha256').update(s, 'utf8').digest('hex');
}

function verdictFor(scenario: any): { verdict: string; reason: string } {
  const plant = asString(scenario.plant ?? scenario.plant_name ?? scenario.subject ?? '').toLowerCase();
  const drama = asString(scenario.drama ?? scenario.title ?? scenario.event ?? '').toLowerCase();
  const days = asNumber(scenario.days ?? scenario.watering_days ?? scenario.elapsed_days, 0);
  const water = asNumber(scenario.water ?? scenario.watering_ml ?? scenario.water_ml, 0);
  const light = asNumber(scenario.light ?? scenario.lux ?? scenario.hours_of_light, 0);
  const dramaScore = normalizeText(drama).length + (drama.includes('queen') ? 12 : 0) + (drama.includes('drama') ? 8 : 0);
  const health = 50 + water + light * 2 - Math.abs(days - 7) * 3 + dramaScore;
  if (health >= 90) return { verdict: 'thriving', reason: 'the drama queen houseplant is thriving' };
  if (health >= 60) return { verdict: 'stable', reason: 'the drama queen houseplant is stable' };
  if (health >= 30) return { verdict: 'dramatic', reason: 'the drama queen houseplant is being dramatic' };
  return { verdict: 'wilting', reason: 'the drama queen houseplant is wilting' };
}

function main(): void {
  const raw = readInput();
  const scenario = parseScenario(raw);
  const { verdict, reason } = verdictFor(scenario);
  const payload = {
    verdict,
    reason,
    plant: asString(scenario.plant ?? scenario.plant_name ?? scenario.subject ?? 'houseplant'),
    drama: asString(scenario.drama ?? scenario.title ?? scenario.event ?? ''),
    days: asNumber(scenario.days ?? scenario.watering_days ?? scenario.elapsed_days, 0),
    water: asNumber(scenario.water ?? scenario.watering_ml ?? scenario.water_ml, 0),
    light: asNumber(scenario.light ?? scenario.lux ?? scenario.hours_of_light, 0),
    input_sha256: sha256(raw),
  };
  const json = JSON.stringify(payload, null, 2) + '\n';
  const txt = `verdict: ${verdict}\nreason: ${reason}\nplant: ${payload.plant}\ndrama: ${payload.drama}\ndays: ${payload.days}\nwater: ${payload.water}\nlight: ${payload.light}\ninput_sha256: ${payload.input_sha256}\n`;
  if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'result.json'), json, 'utf8');
  writeFileSync(join(outputDir, 'verdict.txt'), txt, 'utf8');
}

main();
