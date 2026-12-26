import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';

// Only fixed messages may cross the boundary into a public job log.
export class RunError extends Error {}

export const digest = (value) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');

function checkDirectory(dir) {
  if (!lstatSync(dir).isDirectory())
    throw new Error('Expected a directory without links');
}

function components(segments) {
  const values = segments.map(String);
  if (values.some(isAbsolute)) throw new Error('Expected a relative path');
  const parts = values.flatMap((segment) => segment.split(/[\\/]/));
  if (parts.some((part) => !part || part === '.' || part === '..'))
    throw new Error('Unsafe path component');
  return parts;
}

function walk(root, parts, create) {
  let dir = resolve(root);
  checkDirectory(dir);
  for (const part of parts) {
    dir = join(dir, part);
    if (create) {
      try {
        mkdirSync(dir, { mode: 0o700 });
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
      }
    }
    checkDirectory(dir);
  }
  return dir;
}

export const privateDir = (root, ...segments) =>
  walk(root, components(segments), true);

function filePath(root, segments, create = false) {
  const parts = components(segments);
  const leaf = parts.pop();
  if (!leaf) throw new Error('Missing file name');
  const path = join(walk(root, parts, create), leaf);
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (stat && (!stat.isFile() || stat.nlink !== 1))
    throw new Error('Unsafe file or link');
  return path;
}

export function exists(root, ...segments) {
  try {
    const parts = components(segments);
    const leaf = parts.pop();
    const stat = lstatSync(join(walk(root, parts, false), leaf));
    if (stat.isDirectory()) return true;
    if (!stat.isFile() || stat.nlink !== 1)
      throw new Error('Unsafe file or link');
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

export function readText(root, ...segments) {
  const fd = openSync(
    filePath(root, segments),
    constants.O_RDONLY | constants.O_NOFOLLOW,
  );
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1)
      throw new Error('Unsafe file or link');
    return readFileSync(fd, 'utf8');
  } finally {
    closeSync(fd);
  }
}

export const readJson = (root, ...segments) =>
  JSON.parse(readText(root, ...segments));
export const readLines = (root, ...segments) =>
  readText(root, ...segments)
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line));

export function writeText(root, relativePath, text) {
  const path = filePath(root, [relativePath], true);
  const staged = join(dirname(path), '.tmp-' + randomUUID());
  try {
    writeFileSync(staged, text, { mode: 0o600, flag: 'wx', flush: true });
    renameSync(staged, path);
  } finally {
    rmSync(staged, { force: true });
  }
}

export const writeJson = (root, path, value) =>
  writeText(root, path, JSON.stringify(value) + '\n');

export async function withLock(root, name, callback) {
  const [leaf, ...rest] = components([name + '.lock']);
  if (rest.length) throw new Error('Invalid lock name');
  checkDirectory(root);
  const path = join(root, leaf);
  try {
    mkdirSync(path, { mode: 0o700 });
  } catch (error) {
    if (error.code === 'EEXIST')
      throw new RunError('Another writer holds the lock');
    throw error;
  }
  try {
    return await callback();
  } finally {
    rmdirSync(path);
  }
}
