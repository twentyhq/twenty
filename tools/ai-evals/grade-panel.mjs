import { randomInt } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { digest, exists, readJson, RunError, writeJson } from './files.mjs';
import { JUDGE_MODEL, requestGrade, provider } from './judge.mjs';
import {
  EVIDENCE_JUDGE,
  evidenceVerdict,
  verifyEvidenceGrade,
} from './judge-evidence.mjs';

export const ROUNDS = 5;

function verify(grade, body) {
  if (
    ![grade.input, grade.output, grade.milliseconds].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    )
  )
    throw new RunError('Unexpected grading receipt');
  verifyEvidenceGrade(grade, body);
}

function checkPacket({ body }) {
  if (
    body.model !== JUDGE_MODEL ||
    body.store !== false ||
    body.tools?.length !== 0 ||
    body.tool_choice !== 'none' ||
    body.reasoning?.effort !== 'medium' ||
    body.text?.format?.name !== 'evidence_v4'
  )
    throw new RunError('Unexpected grading request');
}

export async function gradePanel({
  dest,
  items,
  origin,
  signal,
  send = requestGrade,
}) {
  items.forEach(checkPacket);
  const manifest = {
    judge: EVIDENCE_JUDGE,
    model: JUDGE_MODEL,
    origin,
    rounds: ROUNDS,
    answers: items.length,
    binding: digest(items.map(({ id, body }) => [id, body])),
  };
  if (new Set(items.map((x) => x.id)).size !== items.length)
    throw new RunError('Duplicate blind identity');
  const signature = digest(manifest);
  if (!exists(dest, 'manifest.json')) {
    if (readdirSync(dest).length)
      throw new RunError('Unrecognized grading directory');
    writeJson(dest, 'manifest.json', manifest);
  }
  if (digest(readJson(dest, 'manifest.json')) !== signature)
    throw new RunError('Grading inputs have changed');

  const sealed = exists(dest, 'complete.json');
  const votes = items.map(() => []);
  const rounds = Array.from({ length: ROUNDS }, () => []);
  let saved = 0;
  for (const [index, { id, body }] of items.entries()) {
    for (const [round, queue] of rounds.entries()) {
      const identity = digest([signature, id, round + 1]);
      const file = 'votes/' + identity + '.json';
      if (!exists(dest, file)) {
        if (sealed) throw new RunError('Missing sealed grade');
        queue.push({ index, round, identity, file, body });
        continue;
      }
      const receipt = readJson(dest, file);
      if (receipt.pending)
        throw new RunError(
          'Unresolved grading request. Check the provider receipt before resuming.',
        );
      const { grade } = receipt;
      if (
        receipt.identity !== identity ||
        receipt.checksum !== digest({ identity, grade })
      )
        throw new RunError('Invalid grading receipt');
      verify(grade, body);
      votes[index][round] = grade;
      saved++;
    }
  }
  if (
    exists(dest, 'votes') &&
    readdirSync(join(dest, 'votes')).length !== saved
  )
    throw new RunError('Unexpected grading receipt');

  if (send === requestGrade && rounds.some((queue) => queue.length)) provider();
  let stopped = false;
  async function submit(queue) {
    while (!stopped && queue.length) {
      signal?.throwIfAborted();
      const { index, round, identity, file, body } = queue.pop();
      try {
        // A crash after submission may have incurred a charge. Never silently reroll it.
        writeJson(dest, file, { identity, pending: true });
        const start = performance.now();
        const reply = await send(body, signal);
        const grade = evidenceVerdict(
          reply,
          body,
          Math.round(performance.now() - start),
        );
        verify(grade, body);
        writeJson(dest, file, {
          identity,
          grade,
          checksum: digest({ identity, grade }),
        });
        votes[index][round] = grade;
      } catch (error) {
        stopped = true;
        throw error;
      }
    }
  }
  for (const queue of rounds) {
    for (let i = queue.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    const workers = await Promise.allSettled(
      Array.from({ length: Math.min(6, queue.length) }, () => submit(queue)),
    );
    const failed = workers.find((x) => x.status === 'rejected');
    if (failed) throw failed.reason;
  }
  if (new Set(votes.flat().map((vote) => vote.model)).size > 1)
    throw new RunError('Inconsistent served grading model');
  const marker = { manifest: signature, digest: digest(votes) };
  if (sealed) {
    if (digest(readJson(dest, 'complete.json')) !== digest(marker))
      throw new RunError('Invalid grade seal');
  } else writeJson(dest, 'complete.json', marker);
  return votes;
}
