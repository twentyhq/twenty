#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { lstatSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

import { RunError } from './files.mjs';
import { gradeRuns, JUDGE, MODEL } from './judge.mjs';
import { loadPlan, planRun } from './plan.mjs';
import { approvedHarness, inspect, prepare, repoDir } from './prepare.mjs';

process.umask(0o077);
const signal = new AbortController();
process.once('SIGINT', () => signal.abort());
process.once('SIGTERM', () => signal.abort());

function privatePath(input) {
  const full = resolve(input);
  const target = join(realpathSync(dirname(full)), basename(full));
  if (target === repoDir || target.startsWith(repoDir + sep))
    throw new RunError('Keep run data outside the checkout');
  return target;
}

async function setup(runDir, suiteSha) {
  const serverDir = resolve('packages/twenty-server');
  const suitePath = resolve('.claude/hillclimb/ask-ai-chat/cases.json');
  if (!/^[a-f0-9]{64}$/.test(suiteSha))
    throw new RunError('Expected an approved suite digest');
  const identity = inspect({ suitePath, serverDir });
  if (identity.suiteSha !== suiteSha || identity.caseCount !== 61)
    throw new RunError('The approved suite has changed');
  const applicationSha = execFileSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
  const config = {
    ...identity,
    serverDir,
    suitePath,
    applicationSha,
    variant: 'baseline',
    model: 'openai/' + MODEL + '@medium',
    judge: JUDGE,
    timeoutS: 600,
    maxJobs: 2,
    maxAttempts: identity.caseCount,
  };
  await prepare({ runDir, config, synthetic: false, signal: signal.signal });
  const plan = await planRun(runDir, 2, 1);
  return { planned: plan.caseCount, shards: plan.shards };
}

function verified(runDir) {
  const mode = lstatSync(runDir);
  if (!mode.isDirectory() || (mode.mode & 0o077) !== 0)
    throw new RunError('Expected a private run directory');
  const plan = loadPlan(runDir);
  if (
    plan.harnessSha !== approvedHarness().sha ||
    plan.synthetic ||
    plan.judge !== JUDGE
  )
    throw new RunError('Review the grading plan before proceeding');
  return { runDir, plan };
}

async function main(command, ...args) {
  if (
    process.env.EVAL_ONLY !== undefined ||
    !['prepare', 'grade'].includes(command)
  )
    throw new RunError('Expected prepare or grade for a complete suite');
  const flags =
    command === 'prepare' ? ['run', 'suite-sha'] : ['run', 'pair', 'rounds'];
  const { values, tokens } = parseArgs({
    args,
    tokens: true,
    options: Object.fromEntries(flags.map((k) => [k, { type: 'string' }])),
  });
  if (
    !values.run ||
    tokens.length !== Object.keys(values).length ||
    Object.values(values).includes('')
  )
    throw new RunError('Invalid options');
  const runDir = privatePath(values.run);
  if (command === 'prepare') return setup(runDir, values['suite-sha']);
  const runs = [verified(runDir)];
  if (values.pair) {
    const paired = verified(privatePath(values.pair));
    if (
      paired.plan.runId === runs[0].plan.runId ||
      ['model', 'judge', 'suiteSha', 'snapshotSha', 'reps', 'timeoutS'].some(
        (k) => paired.plan[k] !== runs[0].plan[k],
      )
    )
      throw new RunError('Expected two distinct, matched evaluation plans');
    runs.push(paired);
  }
  return gradeRuns(
    runs,
    Number(values.rounds ?? '1'),
    undefined,
    signal.signal,
  );
}

try {
  const result = await main(...process.argv.slice(2));
  console.log(JSON.stringify(result));
} catch (error) {
  console.error(
    error instanceof RunError
      ? error.message
      : 'Check the private evaluation inputs and service configuration.',
  );
  process.exitCode = 1;
}
