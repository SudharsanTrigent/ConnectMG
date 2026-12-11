#!/usr/bin/env node
// Pre-merge credential search (NFR1.7). Works on macOS, Linux and Windows.
// Reads the values in .env.development and .env.release, then looks for any of
// them in the project's files. It prints only file paths and line numbers,
// never a value. Exit code 1 when a value is found, 0 when none is.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const ENV_FILES = ['.env.development', '.env.release'];
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'reference',
  'build',
  'Pods',
  'coverage',
  '.gradle',
]);
const MIN_LENGTH = 4;

function readValues() {
  const values = new Set();
  for (const name of ENV_FILES) {
    const file = path.join(root, name);
    if (!fs.existsSync(file)) {
      continue;
    }
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const index = line.indexOf('=');
      if (index < 0 || line.trim().startsWith('#')) {
        continue;
      }
      const value = line.slice(index + 1).trim();
      if (value.length >= MIN_LENGTH) {
        values.add(value);
      }
    }
  }
  return [...values];
}

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) {
        yield* walk(path.join(dir, entry.name));
      }
    } else if (entry.isFile() && !ENV_FILES.includes(entry.name)) {
      yield path.join(dir, entry.name);
    }
  }
}

const values = readValues();
if (values.length === 0) {
  console.error(
    'No values found in .env.development or .env.release: the search needs the real files on this machine.',
  );
  process.exit(2);
}

let hits = 0;
for (const file of walk(root)) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (text.includes('\u0000')) {
    continue; // binary file
  }
  text.split(/\r?\n/).forEach((line, i) => {
    if (values.some(value => line.includes(value))) {
      hits += 1;
      console.log(`${path.relative(root, file)}:${i + 1}`);
    }
  });
}
process.exit(hits === 0 ? 0 : 1);
