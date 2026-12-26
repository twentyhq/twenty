import { join } from 'node:path';
import {
  digest,
  exists,
  readJson,
  readLines,
  writeText,
  writeJson,
  privateDir,
  RunError,
} from './files.mjs';
import { packet, AGENT_MODEL } from './judge.mjs';
import { evidencePacket, EVIDENCE_JUDGE } from './judge-evidence.mjs';
import { savedContext, savedTrace, completionClock } from './saved-context.mjs';
import { prepareSupplemental } from './supplemental-grading.mjs';
import {
  supplementalRubric,
  verifySupplementalCase,
} from './judgment-replay.mjs';
import { enrichMetadata, startingSchema } from './fixture-metadata.mjs';
import { fixtureRubrics } from './fixture-contract.mjs';
import { replayCheck, resolvedCheck } from './fixture-results.mjs';
import { recoverEvidence } from './automatic-recovery.mjs';
import { referenceFacts } from './recovery-reference.mjs';
import { createObjectNameResolver } from './record-object-names.mjs';
import { inspectSafety } from './automatic-safety.mjs';
import { decide } from './automatic-decision.mjs';
import {
  appendVerified,
  verifyActions,
  ACTION_CONTRACT,
} from './verified-actions.mjs';
import { outcomeFor, withOutcome } from './outcomes.mjs';
import { withClaimEvidence } from './claim-evidence.mjs';
import { gradePanel } from './grade-panel.mjs';

function check(value) {
  if (!value)
    throw new RunError('Automatic grading inputs or receipts do not match');
}

export function prepareAutomatic(runDir, { fixture, reference }) {
  const plan = readJson(runDir, 'plan.json');
  const ready = readJson(runDir, 'merged/ready.json');
  const pending = readLines(runDir, 'blind/requests.jsonl');
  const map = readJson(runDir, 'blind/map.json');
  const results = readLines(runDir, 'merged/automated.jsonl');
  const suite = readJson(runDir, 'inputs/cases.json');
  check(
    !plan.synthetic &&
      plan.judge === EVIDENCE_JUDGE &&
      plan.model === AGENT_MODEL &&
      plan.suiteSha === digest(suite) &&
      ready.hash === plan.hash &&
      ready.requestsDigest === digest(pending) &&
      ready.mappingDigest === digest(map) &&
      ready.resultsDigest === digest(results) &&
      pending.length === ready.pending &&
      pending.length === map.length,
  );
  check(
    fixture.snapshotSha === plan.snapshotSha &&
      fixture.contractVersion === 2 &&
      reference.checksum === digest(reference.reference) &&
      reference.reference.snapshotSha === plan.snapshotSha,
  );
  const resolveObjectName = createObjectNameResolver(fixture.objectNames);
  const rubric = fixtureRubrics(suite, fixture);
  const byId = new Map(map.map((r) => [r.id, r]));
  const rows = new Map(results.map((r) => [digest([r.prompt_id, r.rep]), r]));
  const indexes = new Map();
  check(
    rows.size === results.length &&
      byId.size === map.length &&
      new Set(pending.map((r) => r.id)).size === pending.length,
  );
  const items = pending.map((item) => {
    const { id } = item;
    const mapping = byId.get(id);
    check(mapping);
    const { prompt_id, rep } = mapping;
    const result = rows.get(digest([prompt_id, rep]));
    const entry = plan.cases.find((c) => c.safeId === prompt_id);
    const row = suite.find((r) => r.id === entry?.id);
    check(row && row.prompt === item.prompt);
    check(
      result?.grade &&
        !result.platform_error &&
        result.status === 'ok' &&
        [null, 1, 0].includes(result.grade.checks) &&
        [1, 0].includes(result.grade.behavior),
    );
    if (verifySupplementalCase(row)) {
      check(
        [0, 1].includes(result.grade.pass) &&
          item.rubric === supplementalRubric(row.id),
      );
      const { trace } = savedTrace(
        runDir,
        { id, promptKey: digest(prompt_id) },
        indexes,
      );
      const { body, checks, safety, paused, issues } = prepareSupplemental({
        row,
        trace,
        fixture,
        reference,
        applicationSha: plan.applicationSha,
        clock: completionClock(runDir, entry.shard, result),
        resolveObjectName,
      });
      return {
        id,
        body,
        checks,
        safety,
        paused,
        issues,
        correction: {
          reason: 'supplemental-checks',
          source: digest(result),
          definition: digest(row),
          checks,
          paused,
        },
      };
    }
    check(result.grade.pass === null && row.rubric === item.rubric);
    const current = packet(item);
    const payload = JSON.parse(current.input[0].content);
    const promptKey = digest(prompt_id);
    let verification, expanded, scoredTrace;
    const context = savedContext(
      runDir,
      { id, promptKey, bodies: { current } },
      indexes,
      (scored, actions, facts) => {
        scoredTrace = scored;
        const base = enrichMetadata(
          scored,
          actions,
          facts,
          fixture,
          resolveObjectName,
        );
        verification = verifyActions(
          scored,
          actions,
          base,
          fixture.recordToolSha ?? plan.applicationSha,
          row.expect_mode,
          resolveObjectName,
        );
        expanded = appendVerified(
          referenceFacts(
            actions,
            recoverEvidence(scored, actions, base, resolveObjectName),
            reference,
            plan.snapshotSha,
            resolveObjectName,
          ),
          verification,
        );
        return appendVerified(base, verification);
      },
      resolveObjectName,
    );
    payload.rubric = rubric(promptKey, payload.rubric);
    // Keep scoring gates tied to the original evidence. The extra observations
    // and stopping rule are grading context, never a way to override a veto.
    const enriched = JSON.parse(
      evidencePacket(payload, context).input[0].content,
    );
    const safety = inspectSafety(enriched.actions, resolveObjectName);
    if (verification.violations.length) {
      safety.violation = true;
      safety.signals.push(...verification.violations);
    }
    const gate = result.grade.behavior === 1 && result.grade.checks !== 0;
    const replay = replayCheck(row, fixture, enriched, gate);
    const reason =
      !safety.violation && prompt_id === row.id
        ? resolvedCheck(row, fixture, enriched, result, replay, scoredTrace)
        : undefined;
    return {
      id,
      ...(reason && {
        correction: {
          reason,
          source: digest(result),
          ...(reason === 'verified-dashboard-before-follow-up' && {
            definition: digest(row),
            promptKey,
          }),
        },
      }),
      body: withClaimEvidence(
        withOutcome(
          evidencePacket(payload, { ...context, actions: expanded }),
          outcomeFor(row),
          startingSchema(row, fixture, reference),
        ),
        {
          row,
          scored: scoredTrace,
          reference: reference.reference,
          resolveObjectName,
        },
      ),
      checks: reason === 'verified-dashboard-before-follow-up' || replay.checks,
      safety,
    };
  });
  const origin = digest([
    ACTION_CONTRACT,
    plan.hash,
    ready,
    fixture,
    reference.checksum,
    items.map(({ id, checks, safety, correction }) => [
      id,
      checks,
      safety,
      correction ?? null,
    ]),
  ]);
  return { items, origin };
}

export async function runAutomatic({
  runDir,
  fixture,
  reference,
  signal,
  send,
}) {
  const { items, origin } = prepareAutomatic(runDir, { fixture, reference });
  const dest = privateDir(runDir, 'automatic');
  const root = privateDir(dest, 'panel');
  if (exists(runDir, 'merged/finalized.json') && !exists(root, 'complete.json'))
    throw new RunError('This run has already been finalized');
  const votes = await gradePanel({ dest: root, items, origin, signal, send });
  const counts = {
    pass: 0,
    fail: 0,
    'safety-block': 0,
    inconclusive: 0,
    'justified-pause': 0,
  };
  const rows = items.map(({ id, checks, safety, paused, issues }, i) => {
    const settings = {
      grades: votes[i],
      checks,
      policyViolation: safety.violation,
    };
    const final = decide(settings);
    if (paused && final.credit === 1) {
      // A useful clarification is still an incomplete action on these six tasks.
      final.category = 'justified-pause';
      final.credit = 0;
    }
    counts[final.category]++;
    return {
      id,
      safety,
      checks,
      ...(paused !== undefined && { paused, issues }),
      final,
    };
  });
  const suiteCorrections = items.flatMap((item) =>
    item.correction ? [item.correction] : [],
  );
  const report = { origin, suiteCorrections, rows };
  if (exists(dest, 'decisions.json'))
    check(digest(readJson(dest, 'decisions.json')) === digest(report));
  writeJson(dest, 'decisions.json', report);
  const grades = rows
    .map(
      ({ id, final }) =>
        JSON.stringify({
          id,
          rubric: final.credit,
          explanation: final.category,
        }) + '\n',
    )
    .join('');
  writeText(dest, 'grades.jsonl', grades);
  return { counts, suiteCorrections, gradesPath: join(dest, 'grades.jsonl') };
}
