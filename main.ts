// Boost X entrypoint for make.fun bounty boost-x-daily-20261218-2000.
// Node 22+, standard library only, no network, deterministic.
// Validates POSTS.json (1-4 X post addresses from one account), then copies
// it byte for byte into the output directory ($MAKEFUN_OUTPUT_DIR, default
// /output) as POSTS.json and exits 0. Any invalid input exits 1 with the
// reason on stderr and writes nothing.

import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const POST_URL = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

let raw: Buffer;
try {
  raw = readFileSync(join(here, 'POSTS.json'));
} catch {
  fail('POSTS.json is missing beside main.ts');
}

let data: unknown;
try {
  data = JSON.parse(raw.toString('utf8'));
} catch {
  fail('POSTS.json is not valid JSON');
}

if (typeof data !== 'object' || data === null || Array.isArray(data)) {
  fail('POSTS.json must be an object like {"posts": ["https://x.com/<handle>/status/<id>"]}');
}
const posts = (data as { posts?: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail('POSTS.json "posts" must list 1 to 4 post addresses');
}

const handles = new Set<string>();
const ids = new Set<string>();
const seen = new Set<string>();
for (const post of posts) {
  if (typeof post !== 'string') fail('every entry in "posts" must be a string address');
  const match = POST_URL.exec(post);
  if (!match) fail(`not an X post address: ${post}`);
  handles.add(match[1].toLowerCase());
  if (seen.has(post)) fail(`duplicate post address: ${post}`);
  seen.add(post);
  if (ids.has(match[2])) fail(`duplicate post id: ${match[2]}`);
  ids.add(match[2]);
}
if (handles.size !== 1) fail('all posts must come from one X account');

mkdirSync(out, { recursive: true });
const target = join(out, 'POSTS.json');
writeFileSync(target, raw);
chmodSync(target, 0o644);
console.log(`POSTS.json: ${posts.length} post(s) from @${[...handles][0]} copied to ${target}`);
