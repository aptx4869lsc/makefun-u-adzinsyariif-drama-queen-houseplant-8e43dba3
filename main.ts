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
  for (const name of ['input.json', 'input.txt', 'scenario.json']) {
    const p = join(inputDir, name);
    if (existsSync(p)) return readFileSync(p, 'utf8');
  }
  return readFileSync(join(inputDir, 'input'), 'utf8');
}

function pick(obj: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (typeof v === 'number') return String(v);
  }
  return '';
}

function verdictFor(name: string, drama: number, dramaLines: string[]): string {
  if (dramaLines.length >= 3) return 'full_drama_queen';
  if (dramaLines.length > 0) return 'mild_drama';
  if (drama > 0) return 'mild_drama';
  if (name.length > 0) return 'quiet_plant';
  return 'unknown';
}

function main(): void {
  const raw = readInput();
  const hash = createHash('sha256').update(raw).digest('hex');

  let name = '';
  let drama = 0;
  const dramaLines: string[] = [];

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    name = pick(parsed, ['name', 'plant', 'plantName', 'houseplant', 'title']);
    const d = parsed['drama'] ?? parsed['dramaLevel'] ?? parsed['drama_level'] ?? parsed['level'];
    if (typeof d === 'number') drama = d;
    else if (typeof d === 'string' && d.trim()) drama = Number(d) || 0;
    const lines = parsed['lines'] ?? parsed['dramaLines'] ?? parsed['drama_lines'] ?? parsed['quotes'];
    if (Array.isArray(lines)) {
      for (const l of lines) if (typeof l === 'string' && l.trim()) dramaLines.push(l.trim());
    }
  } catch {
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length) {
      name = lines[0].replace(/^#+\s*/, '');
      for (const l of lines.slice(1)) if (l.length > 2) dramaLines.push(l);
    }
  }

  const verdict = verdictFor(name, drama, dramaLines);
  const out = {
    verdict,
    plant: name,
    drama,
    dramaLineCount: dramaLines.length,
    inputSha256: hash,
    deterministic: true,
  };

  if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'result.json'), JSON.stringify(out, null, 2) + '\n');
  writeFileSync(join(outputDir, 'verdict.txt'), verdict + '\n');
}

main();
