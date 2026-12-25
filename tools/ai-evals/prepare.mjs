import { randomUUID } from 'node:crypto';
import { mkdirSync, readdirSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { harnessDigest } from '../../.claude/hillclimb/_shared/harness.mjs';
import { extendSuite } from './advanced-judgment.mjs';
import { RunError, digest, readJson, writeJson } from './files.mjs';
import { describeCases, positiveInteger } from './plan.mjs';
import {
  prepareSandbox,
  serverBuildDigest,
  verifySnapshot,
} from './sandbox.mjs';
import { syntheticCases } from './synthetic.mjs';

export const toolDir = dirname(fileURLToPath(import.meta.url));
export const repoDir = resolve(toolDir, '../..');
export const workerPath = join(toolDir, 'worker.mjs');
const flowRoot = '.claude/hillclimb';

export function approvedHarness() {
  if (realpathSync(process.cwd()) !== repoDir)
    throw new RunError('Run from repository root');
  const paths = [
    ...readdirSync(toolDir)
      .filter((name) => name.endsWith('.mjs'))
      .sort()
      .map((name) => 'tools/ai-evals/' + name),
    ...[
      'app.sh',
      'reset-workspace.sh',
      'twenty.mjs',
      'merge-rubric-grades.mjs',
    ].map((name) => flowRoot + '/_shared/' + name),
    flowRoot + '/ask-ai-chat/run-eval.mjs',
    'yarn.lock',
  ];
  return { paths, sha: harnessDigest(workerPath, paths, true).sha };
}

export function reviewSuite(suitePath) {
  const cases = extendSuite(readJson(dirname(suitePath), basename(suitePath)));
  describeCases(cases);
  return cases;
}

export function inspect({ suitePath, serverDir }) {
  const inputs = reviewSuite(suitePath);
  return {
    harnessSha: approvedHarness().sha,
    suiteSha: digest(inputs),
    caseCount: inputs.length,
    buildSha: serverBuildDigest(serverDir),
  };
}

export function verifyEnvironment(plan, runDir, serverDir) {
  const harness = approvedHarness();
  if (plan.harnessSha !== harness.sha)
    throw new RunError('Harness approval is stale');
  if (!plan.synthetic) {
    const { snapshotSha, skillsSha } = verifySnapshot({
      runDir,
      config: { serverDir },
    });
    if (
      plan.snapshotSha !== snapshotSha ||
      plan.skillsSha !== skillsSha ||
      plan.buildSha !== serverBuildDigest(serverDir)
    ) {
      throw new RunError('Build or snapshot mismatch');
    }
  }
  return harness;
}

export async function prepare({ runDir, config, synthetic, signal }) {
  const inputs = synthetic ? syntheticCases() : reviewSuite(config.suitePath);
  const identity = {
    harnessSha: approvedHarness().sha,
    suiteSha: digest(inputs),
    caseCount: inputs.length,
    buildSha: synthetic ? 'fixture' : serverBuildDigest(config.serverDir),
  };
  if (!synthetic) {
    if (Object.keys(identity).some((key) => identity[key] !== config[key]))
      throw new RunError(
        'Review the harness, build and suite before preparation',
      );
    if (!/^[a-f0-9]{40}$/.test(config.applicationSha))
      throw new RunError('Expected full application SHA');
  }
  const settings = synthetic
    ? {
        variant: 'baseline',
        model: 'synthetic',
        judge: 'synthetic',
        timeoutS: 20,
        maxAttempts: 1000,
        applicationSha: 'fixture',
        maxJobs: 4,
      }
    : config;
  const { model, judge, applicationSha, variant } = settings;
  if (
    ![model, judge].every(
      (value) => typeof value === 'string' && value.trim(),
    ) ||
    !/^(baseline|v[1-9]\d*)$/.test(variant)
  )
    throw new RunError('Invalid model, judge or variant');
  const timeoutS = positiveInteger(settings.timeoutS, 'timeout');
  const maxAttempts = positiveInteger(settings.maxAttempts, 'attempt budget');
  const maxJobs = positiveInteger(settings.maxJobs, 'worker budget');
  if (timeoutS > 2147483 || maxAttempts < inputs.length)
    throw new RunError('Invalid run limits');
  mkdirSync(runDir, { mode: 0o700 });
  const snapshot = synthetic
    ? { snapshotSha: 'fixture', skillsSha: 'fixture' }
    : await prepareSandbox({ runDir, config, signal });
  const metadata = {
    runId: randomUUID(),
    synthetic,
    model,
    judge,
    variant,
    timeoutS,
    maxAttempts,
    maxJobs,
    applicationSha,
    ...identity,
    ...snapshot,
  };
  writeJson(runDir, 'inputs/cases.json', inputs);
  writeJson(runDir, 'inputs/metadata.json', metadata);
  return metadata;
}
