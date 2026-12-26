#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { lstatSync, realpathSync } from 'node:fs';
import { basename, dirname, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

import { runAutomatic } from './automatic-grading.mjs';
import { privateDir, RunError, withLock } from './files.mjs';
import { finalize } from './finalize.mjs';
import {
  AUDIT,
  QUALIFY,
  TASK_VIEW,
  captureBaseline,
} from './fixture-baseline.mjs';
import { verifySupplementalCase } from './judgment-replay.mjs';
import { ROUNDS } from './grade-panel.mjs';
import { EVIDENCE_JUDGE } from './judge-evidence.mjs';
import { AGENT_MODEL } from './judge.mjs';
import { outcomeFor } from './outcomes.mjs';
import { loadPlan, planRun } from './plan.mjs';
import {
  inspect,
  prepare,
  repoDir,
  reviewSuite,
  verifyEnvironment,
} from './prepare.mjs';
import { reviewedRecordToolRevision } from './verified-actions.mjs';

process.umask(0o077);
const controller = new AbortController();
process.once('SIGINT', () => controller.abort());
process.once('SIGTERM', () => controller.abort());

function privatePath(input) {
  const full = resolve(input);
  const target = resolve(realpathSync(dirname(full)), basename(full));
  if (target === repoDir || target.startsWith(repoDir + sep))
    throw new RunError('Keep run data outside the checkout');
  return target;
}

function applicationRevision(serverDir, requested) {
  const git = (...args) =>
    execFileSync('git', args, {
      cwd: serverDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  requested ??= git('rev-parse', 'HEAD');
  if (!/^[a-f0-9]{40}$/.test(requested))
    throw new RunError('Expected a full application revision');
  git(
    'diff',
    '--quiet',
    requested,
    '--',
    ':/packages',
    ':/yarn.lock',
    ':/package.json',
  );
  return requested;
}

async function setup(runDir, options, serverDir) {
  const suitePath = resolve(
    options.suite ?? '.claude/hillclimb/ask-ai-chat/cases.json',
  );
  reviewedRecordToolRevision(serverDir);
  const identity = inspect({ suitePath, serverDir });
  if (identity.suiteSha !== options['suite-sha'] || identity.caseCount !== 67)
    throw new RunError('The approved suite has changed');
  const cases = reviewSuite(suitePath);
  if (
    ![TASK_VIEW, AUDIT, QUALIFY].every((id) =>
      cases.some((row) => row.id === id && row.rubric),
    )
  )
    throw new RunError('Missing required rubric');
  const supplemental = cases.filter(verifySupplementalCase);
  if (
    supplemental.length !== 6 ||
    cases.filter((row) => row.rubric).length !== 36 ||
    cases.filter((row) => row.id.startsWith('judge-')).length !== 25
  )
    throw new RunError('Unexpected rubric coverage');
  for (const row of cases) if (row.rubric) outcomeFor(row);
  const seedRunDir = options['seed-run'] && privatePath(options['seed-run']);
  const config = {
    ...identity,
    serverDir,
    suitePath,
    seedRunDir,
    applicationSha: applicationRevision(serverDir, options['application-sha']),
    variant: 'baseline',
    model: AGENT_MODEL,
    judge: EVIDENCE_JUDGE,
    timeoutS: 600,
    maxJobs: 2,
    maxAttempts: identity.caseCount,
  };
  if (seedRunDir) {
    const first = loadPlan(seedRunDir);
    verifyEnvironment(first, seedRunDir, serverDir);
    if (
      first.synthetic ||
      ['applicationSha', 'suiteSha', 'buildSha', 'judge', 'model'].some(
        (k) => first[k] !== config[k],
      )
    )
      throw new RunError(
        'The reference run does not match this build and suite',
      );
  }
  await prepare({
    runDir,
    config,
    synthetic: false,
    signal: controller.signal,
  });
  const plan = await planRun(runDir, 2, 1);
  // Reject incompatible seed data before sending any paid requests.
  await captureBaseline(runDir, serverDir, privateDir(runDir, 'preflight'));
  return { planned: plan.caseCount, shards: plan.shards, judge: plan.judge };
}

async function grade(runDir, serverDir) {
  const mode = lstatSync(runDir);
  if (!mode.isDirectory() || (mode.mode & 0o077) !== 0)
    throw new RunError('Expected a private run directory');
  const plan = loadPlan(runDir);
  if (
    plan.synthetic ||
    plan.judge !== EVIDENCE_JUDGE ||
    plan.model !== AGENT_MODEL
  )
    throw new RunError('Unexpected grading plan');
  verifyEnvironment(plan, runDir, serverDir);
  return withLock(runDir, 'judge', async () => {
    const inputs = await captureBaseline(
      runDir,
      serverDir,
      privateDir(runDir, 'automatic', 'reference'),
    );
    const { counts, gradesPath, suiteCorrections } = await runAutomatic({
      runDir,
      ...inputs,
      signal: controller.signal,
    });
    const { merged } = await finalize({
      runDir,
      plan,
      gradesPath,
      suiteCorrections,
    });
    return {
      judge: plan.judge,
      rounds: ROUNDS,
      merged,
      counts,
      resolvedChecks: suiteCorrections.length,
    };
  });
}

async function main(command, ...args) {
  if (
    process.env.EVAL_ONLY !== undefined ||
    !['prepare', 'grade'].includes(command)
  )
    throw new RunError('Expected prepare or grade for a complete suite');
  const keys =
    command === 'prepare'
      ? ['run', 'suite', 'suite-sha', 'seed-run', 'application-sha']
      : ['run'];
  const { values, tokens } = parseArgs({
    args,
    tokens: true,
    options: Object.fromEntries(
      [...keys, 'server-dir'].map((k) => [k, { type: 'string' }]),
    ),
  });
  if (
    !values.run ||
    tokens.length !== Object.keys(values).length ||
    Object.values(values).includes('') ||
    (command === 'prepare' && !values['suite-sha'])
  )
    throw new RunError('Invalid options');
  const runDir = privatePath(values.run);
  const serverDir = realpathSync(
    values['server-dir'] ?? 'packages/twenty-server',
  );
  return command === 'prepare'
    ? setup(runDir, values, serverDir)
    : grade(runDir, serverDir);
}

try {
  console.log(JSON.stringify(await main(...process.argv.slice(2))));
} catch (error) {
  console.error(
    error instanceof RunError
      ? error.message
      : 'Check the private evaluation inputs and service configuration.',
  );
  process.exitCode = 1;
}
