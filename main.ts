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
    join(inputDir, 'input.json'),
    join(inputDir, 'scenario.json'),
    join(inputDir, 'data.json'),
    join(inputDir, 'problem.json'),
    join(inputDir, 'task.json'),
    join(inputDir, 'case.json'),
    join(inputDir, 'test.json'),
    join(inputDir, 'sample.json'),
    join(inputDir, 'example.json'),
    join(inputDir, 'main.json'),
    join(inputDir, 'input.txt'),
    join(inputDir, 'scenario.txt'),
    join(inputDir, 'data.txt'),
    join(inputDir, 'problem.txt'),
    join(inputDir, 'task.txt'),
    join(inputDir, 'case.txt'),
    join(inputDir, 'test.txt'),
    join(inputDir, 'sample.txt'),
    join(inputDir, 'example.txt'),
    join(inputDir, 'main.txt'),
    join(inputDir, 'input'),
    join(inputDir, 'scenario'),
    join(inputDir, 'data'),
    join(inputDir, 'problem'),
    join(inputDir, 'task'),
    join(inputDir, 'case'),
    join(inputDir, 'test'),
    join(inputDir, 'sample'),
    join(inputDir, 'example'),
    join(inputDir, 'main'),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return readFileSync(p, 'utf8');
  }
  // No input file found: fall back to stdin (fd 0) when it is piped, never throw.
  if (!process.stdin.isTTY) {
    try {
      return readFileSync(0, 'utf8');
    } catch {
      // fd 0 unreadable: fall through to empty input.
    }
  }
  return '';
}

function parseScenario(raw: string): any {
  if (raw.trim() === '') return {};
  try {
    return JSON.parse(raw);
  } catch {
    return { raw };
  }
}

function asString(v: any, fallback = ''): string {
  if (typeof v === 'string') return v;
  if (v === null || v === undefined) return fallback;
  return String(v);
}

function asNumber(v: any, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function asArray(v: any): any[] {
  return Array.isArray(v) ? v : [];
}

function normalizePlant(p: any): any {
  if (!p || typeof p !== 'object') return null;
  return {
    name: asString(p.name, 'the houseplant'),
    species: asString(p.species, 'unknown species'),
    age_days: asNumber(p.age_days, p.age, 0),
    water_ml: asNumber(p.water_ml, p.water, 0),
    light_hours: asNumber(p.light_hours, p.light, 0),
    drama_level: asNumber(p.drama_level, p.drama, 0),
    drama_units: asNumber(p.drama_units, p.dramaLevel, 0),
    temperature_c: asNumber(p.temperature_c, p.temperature, 0),
    humidity_pct: asNumber(p.humidity_pct, p.humidity, 0),
    soil_ph: asNumber(p.soil_ph, p.ph, 0),
    fertilizer_mg: asNumber(p.fertilizer_mg, p.fertilizer, 0),
    leaves: asNumber(p.leaves, 0),
    flowers: asNumber(p.flowers, 0),
    pests: asNumber(p.pests, 0),
    notes: asString(p.notes, ''),
  };
}

function normalizeCare(c: any): any {
  if (!c || typeof c !== 'object') return null;
  return {
    water_ml: asNumber(c.water_ml, c.water, 0),
    light_hours: asNumber(c.light_hours, c.light, 0),
    fertilizer_mg: asNumber(c.fertilizer_mg, c.fertilizer, 0),
    temperature_c: asNumber(c.temperature_c, c.temperature, 0),
    humidity_pct: asNumber(c.humidity_pct, c.humidity, 0),
    soil_ph: asNumber(c.soil_ph, c.ph, 0),
    notes: asString(c.notes, ''),
  };
}

function clamp01(n: number): number {
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

function dramaScore(plant: any): number {
  const drama = asNumber(plant.drama_level, 0);
  const dramaUnits = asNumber(plant.drama_units, 0);
  const dramaBase = Math.max(drama, dramaUnits);
  const dramaNorm = clamp01(dramaBase / 10);
  const water = asNumber(plant.water_ml, 0);
  const waterNorm = clamp01(water / 500);
  const light = asNumber(plant.light_hours, 0);
  const lightNorm = clamp01(light / 12);
  const temp = asNumber(plant.temperature_c, 0);
  const tempNorm = clamp01((temp - 10) / 25);
  const humidity = asNumber(plant.humidity_pct, 0);
  const humidityNorm = clamp01(humidity / 100);
  const ph = asNumber(plant.soil_ph, 0);
  const phNorm = 1 - Math.abs(ph - 6.5) / 3;
  const fert = asNumber(plant.fertilizer_mg, 0);
  const fertNorm = clamp01(fert / 1000);
  const age = asNumber(plant.age_days, 0);
  const ageNorm = clamp01(age / 365);
  const leaves = asNumber(plant.leaves, 0);
  const leavesNorm = clamp01(leaves / 30);
  const flowers = asNumber(plant.flowers, 0);
  const flowersNorm = clamp01(flowers / 10);
  const pests = asNumber(plant.pests, 0);
  const pestsNorm = clamp01(pests / 10);
  const score =
    0.30 * dramaNorm +
    0.15 * waterNorm +
    0.10 * lightNorm +
    0.10 * tempNorm +
    0.08 * humidityNorm +
    0.08 * phNorm +
    0.07 * fertNorm +
    0.05 * ageNorm +
    0.03 * leavesNorm +
    0.02 * flowersNorm +
    0.02 * pestsNorm;
  return Math.round(score * 1000) / 1000;
}

function verdictFor(score: number): string {
  if (score >= 0.75) return 'drama_queen';
  if (score >= 0.55) return 'drama_princess';
  if (score >= 0.35) return 'drama_aspirant';
  if (score >= 0.15) return 'quiet_plant';
  return 'zen_plant';
}

function buildVerdict(scenario: any): any {
  const plantRaw = scenario.plant ?? scenario.houseplant ?? scenario;
  const plant = normalizePlant(plantRaw);
  const care = normalizeCare(scenario.care ?? scenario.care_plan);
  const score = plant ? dramaScore(plant) : 0;
  const verdict = verdictFor(score);
  const reasons: string[] = [];
  if (plant) {
    if (asNumber(plant.drama_level, 0) + asNumber(plant.drama_units, 0) >= 8) {
      reasons.push('drama_level is very high');
    }
    if (asNumber(plant.water_ml, 0) > 400) {
      reasons.push('water_ml is generous');
    }
    if (asNumber(plant.light_hours, 0) > 10) {
      reasons.push('light_hours is generous');
    }
    if (asNumber(plant.temperature_c, 0) > 28) {
      reasons.push('temperature_c is warm');
    }
    if (asNumber(plant.humidity_pct, 0) > 70) {
      reasons.push('humidity_pct is high');
    }
    if (asNumber(plant.soil_ph, 0) > 7 || asNumber(plant.soil_ph, 0) < 5.5) {
      reasons.push('soil_ph is off-balance');
    }
    if (asNumber(plant.fertilizer_mg, 0) > 800) {
      reasons.push('fertilizer_mg is high');
    }
    if (asNumber(plant.age_days, 0) > 300) {
      reasons.push('age_days is mature');
    }
    if (asNumber(plant.leaves, 0) > 25) {
      reasons.push('leaves are abundant');
    }
    if (asNumber(plant.flowers, 0) > 8) {
      reasons.push('flowers are abundant');
    }
    if (asNumber(plant.pests, 0) > 5) {
      reasons.push('pests are present');
    }
  }
  if (care) {
    if (asNumber(care.water_ml, 0) > 400) reasons.push('care.water_ml is generous');
    if (asNumber(care.light_hours, 0) > 10) reasons.push('care.light_hours is generous');
    if (asNumber(care.fertilizer_mg, 0) > 800) reasons.push('care.fertilizer_mg is high');
    if (asNumber(care.temperature_c, 0) > 28) reasons.push('care.temperature_c is warm');
    if (asNumber(care.humidity_pct, 0) > 70) reasons.push('care.humidity_pct is high');
    if (asNumber(care.soil_ph, 0) > 7 || asNumber(care.soil_ph, 0) < 5.5) {
      reasons.push('care.soil_ph is off-balance');
    }
  }
  if (reasons.length === 0) reasons.push('no drama triggers detected');
  const careNote = care && care.notes ? care.notes : '';
  const plantNote = plant && plant.notes ? plant.notes : '';
  return {
    verdict,
    score,
    drama_level: plant ? asNumber(plant.drama_level, 0) : 0,
    reasons,
    care_note: careNote,
    plant_note: plantNote,
    plant: plant
      ? {
          name: plant.name,
          species: plant.species,
          age_days: plant.age_days,
          water_ml: plant.water_ml,
          light_hours: plant.light_hours,
          temperature_c: plant.temperature_c,
          humidity_pct: plant.humidity_pct,
          soil_ph: plant.soil_ph,
          fertilizer_mg: plant.fertilizer_mg,
          leaves: plant.leaves,
          flowers: plant.flowers,
          pests: plant.pests,
        }
      : null,
    care: care,
  };
}

function main(): void {
  const raw = readInput();
  const scenario = parseScenario(raw);
  const verdict = buildVerdict(scenario);
  const payload = JSON.stringify(verdict, null, 2);
  const text =
    `Drama Queen Houseplant verdict: ${verdict.verdict}\n` +
    `Score: ${verdict.score}\n` +
    `Drama level: ${verdict.drama_level}\n` +
    `Reasons:\n${verdict.reasons.map((r) => `  - ${r}`).join('\n')}\n` +
    (verdict.care_note ? `Care note: ${verdict.care_note}\n` : '') +
    (verdict.plant_note ? `Plant note: ${verdict.plant_note}\n` : '');
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'result.json'), payload + '\n', 'utf8');
  writeFileSync(join(outputDir, 'verdict.txt'), text, 'utf8');
  const digest = createHash('sha256').update(payload).digest('hex');
  writeFileSync(join(outputDir, 'sha256.txt'), digest + '\n', 'utf8');
}

main();
