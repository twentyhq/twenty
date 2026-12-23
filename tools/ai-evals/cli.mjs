#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { basename, dirname, resolve, sep } from 'node:path';
import { existsSync, lstatSync, realpathSync } from 'node:fs';
import { RunError, readJson } from './files.mjs';
import { approvedHarness, inspect, prepare, repoDir } from './prepare.mjs';
import { loadPlan, planRun, positiveInteger } from './plan.mjs';
import { run } from './pool.mjs';
import { merge } from './merge.mjs';
import { EVIDENCE_JUDGE } from './judge-evidence.mjs';
import { finalize, report } from './finalize.mjs';

const commands = {
  inspect: ['suite', 'server-dir'],
  prepare: ['out', 'config', 'synthetic'],
  plan: ['run', 'shards', 'reps'],
  run: ['run', 'shard', 'jobs', 'server-dir', 'retry-errors'],
  merge: ['run'],
  finalize: ['run', 'grades'],
  report: ['run', 'public'],
};
const flags = new Set(['synthetic', 'public', 'retry-errors']);
const request = new AbortController();
process.once('SIGINT', () => request.abort());
process.once('SIGTERM', () => request.abort());
process.umask(0o077);

function parse(command, args) {
  if (!Object.hasOwn(commands, command)) throw new RunError('Unknown command');
  const options = Object.fromEntries(
    commands[command].map((key) => [
      key,
      { type: flags.has(key) ? 'boolean' : 'string' },
    ]),
  );
  const { values, tokens } = parseArgs({ args, options, tokens: true });
  if (
    tokens.length !== Object.keys(values).length ||
    Object.values(values).includes('')
  )
    throw new RunError('Invalid options');
  if (process.env.EVAL_ONLY !== undefined)
    throw new RunError('EVAL_ONLY is forbidden for managed runs');
  return values;
}

function readConfig(path) {
  const config = readJson(dirname(path), basename(path));
  for (const key of [
    'serverDir',
    'suitePath',
    'seedDump',
    'seedStorage',
    'seedRunDir',
  ]) {
    if (config[key]) config[key] = resolve(dirname(path), config[key]);
  }
  return config;
}

function privateRunPath(value) {
  if (!value) throw new RunError('Provide a private run directory');
  const path = resolve(value);
  const target = resolve(realpathSync(dirname(path)), basename(path));
  if (target === repoDir || target.startsWith(repoDir + sep))
    throw new RunError('Keep run data outside the repository');
  return target;
}

let stage = 'preflight';
async function main(command, ...args) {
  if (!command || command === '--help') {
    console.log(`Run from the repository root with node tools/ai-evals/cli.mjs
  inspect --suite FILE [--server-dir DIR]
  prepare --out NEW_DIR (--config FILE | --synthetic)
  plan --run DIR [--shards N] [--reps N]
  run --run DIR [--jobs N | --shard I/N] [--server-dir DIR] [--retry-errors]
  merge --run DIR
  finalize --run DIR [--grades FILE]
  report --run DIR --public

Keep run directories private and outside the checkout. See tools/ai-evals/README.md.`);
    return;
  }
  const opts = parse(command, args);
  const signal = request.signal;
  const serverDir = resolve(opts['server-dir'] ?? 'packages/twenty-server');
  if (command === 'inspect')
    return inspect({ suitePath: resolve(opts.suite), serverDir });
  if (command === 'prepare') {
    if (Boolean(opts.synthetic) === Boolean(opts.config))
      throw new RunError('Choose --config or --synthetic');
    const config = opts.config ? readConfig(resolve(opts.config)) : undefined;
    if (config) config.serverDir ??= serverDir;
    const metadata = await prepare({
      runDir: privateRunPath(opts.out),
      config,
      synthetic: !!opts.synthetic,
      signal,
    });
    return {
      prepared: true,
      synthetic: metadata.synthetic,
      cases: metadata.caseCount,
    };
  }
  const runDir = privateRunPath(opts.run);
  if (
    !existsSync(runDir) ||
    !lstatSync(runDir).isDirectory() ||
    (lstatSync(runDir).mode & 0o077) !== 0
  )
    throw new RunError('Expected private run directory');
  if (command === 'plan') {
    const plan = await planRun(
      runDir,
      positiveInteger(opts.shards ?? 1, 'shards'),
      positiveInteger(opts.reps ?? 1, 'reps'),
    );
    return {
      shards: plan.shards,
      planned: plan.cases.length * plan.reps,
      synthetic: plan.synthetic,
    };
  }
  const plan = loadPlan(runDir);
  if (approvedHarness().sha !== plan.harnessSha)
    throw new RunError('Harness approval is stale');
  if (command !== 'run') stage = command;
  if (command === 'run') {
    await run({
      runDir,
      plan,
      serverDir,
      signal,
      jobs: opts.jobs,
      selection: opts.shard,
      retryErrors: opts['retry-errors'],
      onStart: () => {
        stage = 'run';
      },
    });
    return { executionComplete: true, synthetic: plan.synthetic };
  }
  if (command === 'merge') {
    const { completed, pending } = await merge({ runDir, plan });
    return { completed, pending, synthetic: plan.synthetic };
  }
  if (command === 'finalize') {
    if (!plan.synthetic && plan.judge === EVIDENCE_JUDGE)
      throw new RunError('Use ci.mjs grade for a managed evaluation');
    const { merged } = await finalize({
      runDir,
      plan,
      gradesPath: opts.grades && resolve(opts.grades),
    });
    return { merged, synthetic: plan.synthetic };
  }
  if (!opts.public) throw new RunError('Specify --public');
  return report({ runDir, plan });
}

try {
  const result = await main(...process.argv.slice(2));
  if (result) console.log(JSON.stringify(result));
} catch (error) {
  // Files, model responses and exception messages can contain sensitive data.
  const reason =
    error instanceof RunError
      ? error.message
      : 'Check the command, pinned inputs and private run files';
  console.error(stage + ' failed. ' + reason);
  process.exitCode = stage === 'preflight' ? 2 : 1;
}
