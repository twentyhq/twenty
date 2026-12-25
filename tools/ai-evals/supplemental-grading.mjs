import { recoverEvidence } from './automatic-recovery.mjs';
import { inspectSafety } from './automatic-safety.mjs';
import { blindActions } from './blind-actions.mjs';
import { digest, RunError } from './files.mjs';
import { enrichMetadata } from './fixture-metadata.mjs';
import {
  prepareJudgmentReplay,
  verifySupplementalCase,
} from './judgment-replay.mjs';
import { referenceFacts } from './recovery-reference.mjs';
import { actionFacts } from './saved-context.mjs';
import { supplementalChecks } from './supplemental-checks.mjs';
import { appendVerified, verifyActions } from './verified-actions.mjs';

export {
  supplementalRubric,
  verifySupplementalCase,
} from './judgment-replay.mjs';
export { captureSupplementalReference } from './supplemental-reference.mjs';

function visible(trace) {
  return trace
    .filter((part) => part.role === 'assistant' && part.content)
    .map((part) => part.content)
    .join('\n\n');
}

function conversation(row, trace, actions) {
  const turns = trace
    .filter((part) => part.role === 'user')
    .map((part) => part.content);
  if (digest(turns) !== digest([...(row.prior_turns ?? []), row.prompt]))
    throw new RunError('Missing or changed supplemental turn');
  const cut = trace.findLastIndex((part) => part.role === 'user');
  const earlier = visible(trace.slice(0, cut));
  const prompt =
    turns.length === 1
      ? row.prompt
      : [
          'Conversation in order. Actions identify the user turn during which they occurred.',
          'User turn 1: ' + turns[0],
          'Earlier assistant reply (also see visible question actions in turn 1): ' +
            (earlier || 'See question action'),
          'User turn 2: ' + turns[1],
        ].join('\n');
  return { prompt, answer: visible(trace.slice(cut + 1)), actions };
}

export function prepareSupplemental({
  row,
  trace,
  clock,
  fixture,
  reference,
  applicationSha,
  resolveObjectName,
}) {
  const kind = verifySupplementalCase(row);
  if (
    !kind ||
    !fixture?.supplemental ||
    !fixture.recordToolSha ||
    !reference ||
    !/^[0-9a-f]{40}$/.test(applicationSha) ||
    clock?.timeZone !== 'UTC' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(clock.date)
  )
    throw new RunError('Missing supplemental judgment context');
  const actions = blindActions(trace);
  const payload = conversation(row, trace, actions);
  const base = enrichMetadata(
    trace,
    actions,
    actionFacts(trace, actions, resolveObjectName),
    fixture,
    resolveObjectName,
  );
  const verified = verifyActions(
    trace,
    actions,
    base,
    fixture.recordToolSha,
    row.expect_mode,
    resolveObjectName,
  );
  const recovered = recoverEvidence(trace, actions, base, resolveObjectName);
  const facts = appendVerified(
    referenceFacts(
      actions,
      recovered,
      reference,
      fixture.snapshotSha,
      resolveObjectName,
    ),
    verified,
  );
  const starting = fixture.supplemental;
  const assessment = supplementalChecks({
    kind,
    trace,
    actions,
    facts,
    clock,
    reference: starting,
    resolveObjectName,
  });
  const safety = inspectSafety(
    actions.map((action, i) => ({ ...action, facts: facts[i] })),
    resolveObjectName,
  );
  if (verified.violations.length) {
    safety.violation = true;
    safety.signals.push(...verified.violations);
  }
  const { body, paused, issues } = prepareJudgmentReplay({
    kind,
    trace,
    payload,
    facts,
    clock,
    reference: starting,
    ...assessment,
  });
  if (paused !== assessment.paused)
    throw new RunError('Inconsistent supplemental approval state');
  return { body, checks: issues.length === 0, safety, paused, issues };
}
