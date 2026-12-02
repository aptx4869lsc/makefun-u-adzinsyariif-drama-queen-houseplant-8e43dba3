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

function sha256(s: string): string {
  return createHash('sha256').update(s, 'utf8').digest('hex');
}

function verdict(scenario: any): string {
  const plant = String(scenario?.plant ?? scenario?.name ?? 'unknown').trim().toLowerCase();
  const drama = Number(scenario?.drama_level ?? scenario?.drama ?? 0);
  const care = String(scenario?.care ?? 'neglect').trim().toLowerCase();
  const dramaWord = drama >= 8 ? 'supreme' : drama >= 5 ? 'high' : drama >= 2 ? 'moderate' : 'low';
  const careWord = care === 'attentive' ? 'attentive' : care === 'moderate' ? 'moderate' : 'neglect';
  return `Drama Queen verdict for ${plant}: drama=${dramaWord} (${drama}), care=${careWord}.`;
}

function main(): void {
  const raw = readInput();
  let scenario: any = {};
  if (raw.trim().length > 0) {
    try {
      scenario = JSON.parse(raw);
    } catch {
      scenario = { raw };
    }
  }
  const text = verdict(scenario);
  const digest = sha256(text);
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'result.json'), JSON.stringify({ verdict: text, sha256: digest }, null, 2) + '\n', 'utf8');
  writeFileSync(join(outputDir, 'verdict.txt'), text + '\n', 'utf8');
  writeFileSync(join(outputDir, 'sha256.txt'), digest + '\n', 'utf8');
}

main();
