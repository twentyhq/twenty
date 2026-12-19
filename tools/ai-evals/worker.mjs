import { runEval } from '../../.claude/hillclimb/_shared/harness.mjs';
import {
  askAiHooks,
  tagCases,
} from '../../.claude/hillclimb/ask-ai-chat/run-eval.mjs';
import { privateDir, readJson } from './files.mjs';
import { openJournal } from './journal.mjs';
import { loadPlan, shardNumber } from './plan.mjs';
import { syntheticHooks } from './synthetic.mjs';

const [runDir, selection, hash] = process.argv.slice(2);
const plan = loadPlan(runDir);
const shard = shardNumber(selection, plan.shards);
const flow = privateDir(runDir, 'shards', shard);
const state = readJson(flow, '_state.json');
if (
  plan.hash !== hash ||
  state.harness_sha !== plan.harnessSha ||
  (!plan.synthetic && !process.env.EVAL_SANDBOX)
) {
  throw new Error('Unverified worker');
}
const ids = new Set(
  plan.cases.filter((entry) => entry.shard === shard).map((entry) => entry.id),
);
const cases = readJson(runDir, 'inputs/cases.json').filter((input) =>
  ids.has(input.id),
);
const hooks = plan.synthetic
  ? syntheticHooks(cases)
  : { ...askAiHooks, loadCases: async () => tagCases(cases) };
const journal = openJournal(flow, plan, shard);
runEval({ ...hooks, runnerUrl: import.meta.url, journal }, [
  '--flow',
  flow,
  '--model',
  plan.model,
  '--variant',
  plan.variant,
  '--reps',
  String(plan.reps),
  '--timeout-s',
  String(plan.timeoutS),
]);
