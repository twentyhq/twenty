#!/usr/bin/env node
// Ask AI chat eval runner: see README.md beside it.
// Sends each case through the real chat path (GraphQL sendChatMessage -> worker -> model + tools)
// on a local server with the seeded Apple workspace, then reads the turn back from Postgres.
// Rubric grades come later from a subscription-session judge (judge/JUDGE.md); merge-rubric-grades.mjs
// folds them into results.jsonl and recomputes `pass`.

import { readFileSync } from 'node:fs';
import { chatPerfFrom, gradeChatCase, runChatCase } from '../_shared/chat.mjs';
import { runEval } from '../_shared/harness.mjs';

const CASES_PATH = new URL('./cases.json', import.meta.url);

async function loadCases() {
  const cases = JSON.parse(readFileSync(CASES_PATH, 'utf8'));
  const only = process.env.EVAL_ONLY?.split(',');
  return (only ? cases.filter(c => only.includes(c.id)) : cases).map(c => ({ ...c, tags: [c.category, c.difficulty].filter(Boolean) }));
}

runEval({ runnerUrl: import.meta.url, loadCases, runCase: runChatCase, gradeCase: gradeChatCase, perfFrom: chatPerfFrom });
