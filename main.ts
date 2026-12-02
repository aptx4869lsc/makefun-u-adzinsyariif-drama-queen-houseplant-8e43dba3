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
  const candidates = [join(inputDir, 'input.json'), join(inputDir, 'scenario.json'), join(inputDir, 'data.json'), join(inputDir, 'input.txt')];
  for (const p of candidates) {
    if (existsSync(p)) return readFileSync(p, 'utf8');
  }
  // No input file found: read stdin if it is piped, otherwise produce an
  // empty transcript and exit 0. Never throw ENOENT on /dev/stdin.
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
    return { raw };
  }
}

function asString(v: any, d = ''): string {
  return typeof v === 'string' ? v : d;
}

function asNumber(v: any, d = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : d;
}

function asBool(v: any, d = false): boolean {
  return typeof v === 'boolean' ? v : d;
}

function asArray(v: any): any[] {
  return Array.isArray(v) ? v : [];
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

function dramaScore(s: any): number {
  let score = 0;
  const name = asString(s.name).toLowerCase();
  const species = asString(s.species).toLowerCase();
  const mood = asString(s.mood).toLowerCase();
  const care = s.care || {};

  if (/drama|queen|diva|prima|star|celebrity|opera|soap|melodrama/.test(name)) score += 12;
  if (/fern|orchid|ficus|monstera|calathea|banana|palm|aloe|succulent|rose|lily|hibiscus|azalea|gardenia|jasmine/.test(species)) score += 6;
  if (/drama|queen|diva|prima|star|celebrity|opera|soap|melodrama/.test(species)) score += 10;
  if (/drama|queen|diva|prima|star|celebrity|opera|soap|melodrama/.test(mood)) score += 8;

  const waterDays = asNumber(care.water_days, 7);
  if (waterDays < 3) score += 5;
  if (waterDays > 14) score += 4;

  const light = asString(care.light).toLowerCase();
  if (/direct|harsh|full sun|noon/.test(light)) score += 5;
  if (/dark|shade|no light|cave/.test(light)) score += 4;

  const humidity = asNumber(care.humidity, 50);
  if (humidity < 30 || humidity > 80) score += 4;

  const temperature = asNumber(care.temperature, 22);
  if (temperature < 10 || temperature > 35) score += 5;

  const fertilizer = asString(care.fertilizer).toLowerCase();
  if (/over|too much|heavy/.test(fertilizer)) score += 4;

  const repot = asString(care.repot).toLowerCase();
  if (/never|rootbound|cramped/.test(repot)) score += 3;

  const dramaEvents = asArray(s.drama_events);
  score += Math.min(dramaEvents.length, 6) * 3;

  const dramaLines = asArray(s.drama_lines);
  score += Math.min(dramaLines.length, 5) * 2;

  const dramaTraits = asArray(s.drama_traits);
  score += Math.min(dramaTraits.length, 4) * 2;

  return clamp(score, 0, 100);
}

function classify(score: number): string {
  if (score >= 70) return 'full_drama_queen';
  if (score >= 45) return 'drama_princess';
  if (score >= 25) return 'drama_aspirant';
  return 'quiet_green';
}

function verdict(s: any): string {
  const score = dramaScore(s);
  const cls = classify(score);
  const name = asString(s.name) || 'the unnamed houseplant';
  const species = asString(s.species) || 'unknown species';
  const mood = asString(s.mood) || 'neutral';

  const lines: string[] = [];
  lines.push(`Drama Queen Houseplant verdict for ${name} (${species})`);
  lines.push(`Mood: ${mood}`);
  lines.push(`Drama score: ${score}/100`);
  lines.push(`Classification: ${cls}`);
  lines.push('');

  if (cls === 'full_drama_queen') {
    lines.push('This plant is a certified drama queen. It demands attention, throws');
    lines.push('tantrums over watering schedules, and treats every care routine like a');
    lines.push('red-carpet premiere. Give it the spotlight or it will wilt on cue.');
  } else if (cls === 'drama_princess') {
    lines.push('This plant has strong dramatic tendencies. It enjoys a little theatre');
    lines.push('around its care but can be calmed with consistent attention and a');
    lines.push('predictable routine. A supporting role in the houseplant drama.');
  } else if (cls === 'drama_aspirant') {
    lines.push('This plant is an aspiring drama queen. It shows occasional flair but');
    lines.push('mostly keeps a low profile. With a bit more neglect or neglect-adjacent');
    lines.push('care it could graduate to full drama status.');
  } else {
    lines.push('This plant is refreshingly quiet. It asks for little and gives back');
    lines.push('steady green companionship. No drama here — just good, calm foliage.');
  }

  return lines.join('\n') + '\n';
}

function main(): void {
  const raw = readInput();
  const scenario = parseScenario(raw);

  const score = dramaScore(scenario);
  const cls = classify(score);
  const text = verdict(scenario);
  const sha = createHash('sha256').update(text).digest('hex');

  mkdirSync(outputDir, { recursive: true });

  const result = {
    name: asString(scenario.name),
    species: asString(scenario.species),
    mood: asString(scenario.mood),
    drama_score: score,
    classification: cls,
    verdict_sha256: sha,
    deterministic: true,
  };

  writeFileSync(join(outputDir, 'result.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
  writeFileSync(join(outputDir, 'verdict.txt'), text, 'utf8');
  writeFileSync(join(outputDir, 'sha256.txt'), sha + '\n', 'utf8');
}

main();
