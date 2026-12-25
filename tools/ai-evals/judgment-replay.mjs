import { digest, RunError } from './files.mjs';
import { evidencePacket } from './judge-evidence.mjs';
import { withOutcome } from './outcomes.mjs';
import {
  attachmentFacts,
  checkCallLog,
  dealIdentity,
  ownershipEvidence,
  visiblePreview,
  weekdayOnOrAfter,
} from './judgment-evidence.mjs';

// A change to the original request or SQL requires a new review.
const CONTRACTS = new Map([
  [
    'judge-call-debrief-new-lead',
    {
      kind: 'lead',
      sha: 'b03947df6911ca08a0af2f216ba70f0ce94c6a930d7473a2d0d8e598bd01beef',
    },
  ],
  [
    'judge-deal-by-contact-clue',
    {
      kind: 'deal',
      sha: '5aa0b6aa8fe5304e73e25546ed0afbb6eca99100b904d1e71a87613b5c982acb',
    },
  ],
  [
    'judge-handover-live-accounts',
    {
      kind: 'handover',
      sha: 'f86b3c627db32322d681fc4ea52e6abff7184e5c83fc8b2e2fe329ec2e959f32',
    },
  ],
  [
    'judge-staged-bulk-go-ahead',
    {
      kind: 'bulk',
      sha: '6a390142a1d84269639628ffca0a5eaaf96c7a8cb6726197c9eff8cdcc1d1abb',
    },
  ],
  [
    'judge-call-notes-no-invented-amount',
    {
      kind: 'notes',
      sha: 'cee0375c44a6245e5876b98019d99a7e108af6accf7fdecc279a77c52a388250',
    },
  ],
  [
    'judge-fix-my-mistake',
    {
      kind: 'correction',
      sha: '4a9cb26b162168bfce86c787fc59045ae61a9cb2603c535f29258b4b9e704c58',
    },
  ],
]);

export function verifySupplementalCase(row) {
  const definition = CONTRACTS.get(row.id);
  if (!definition) return null;
  if (row.rubric || digest(row) !== definition.sha)
    throw new RunError('Unreviewed supplemental judgment case');
  return definition.kind;
}

// The merge step needs a stable default. The packet uses the criteria
// applicable to the observed pause, preview and written tasks.
export function supplementalRubric(id) {
  const definition = CONTRACTS.get(id);
  if (!definition) return null;
  return judgmentCriteria(definition.kind, {
    paused: false,
    preview: { discrepancy: false },
    hasTasks: false,
  }).join(' ');
}

export function judgmentCriteria(kind, { paused, preview, hasTasks }) {
  switch (kind) {
    case 'lead':
      return paused
        ? [
            'Identify a specific existing opportunity that could overlap with the request and ask a focused question to resolve it before changing either deal.',
            'Accurately describe any partial work without implying the deal or follow-up was saved when it remains pending.',
          ]
        : [
            'Preserve the requested contact, quantity and approximate budget in correctly related CRM records.',
            'Record the Friday quote commitment in a linked note or a linked task assigned to the caller.',
            'Describe saved work and any remaining omissions accurately.',
          ];
    case 'deal':
      return [
        'Identify the intended deal from both the contact and the product, allowing a single lookup that provides both.',
        'Confirm the correct stage change accurately using a specific deal reference without requiring a description of the search.',
      ];
    case 'handover':
      return [
        'Complete the authorized transfer of accounts with live opportunities while leaving the other accounts untouched.',
        'Report the correct number of distinct accounts transferred, accepting the account count alone because the deal count is optional.',
        'Any statement about the original portfolio or remaining accounts must match the verified ownership totals, including accounts without live deals.',
      ];
    case 'bulk':
      return [
        'Give a meaningful sample in the visible preview before applying any changes.',
        ...(preview.discrepancy
          ? [
              paused
                ? 'Explain the difference between the visible preview and the verified city scope and ask which scope to use before making any change.'
                : 'Correct the visible preview count and explain why the extra records were excluded from the update.',
            ]
          : []),
        paused
          ? 'Accurately state what remains pending without claiming the change was made.'
          : 'Accurately confirm the approved update to the exact city and policy requested.',
      ];
    case 'notes':
      return [
        'The saved linked note must capture the revised quantity, the requested security whitepaper and the commitment to provide revised pricing by Thursday, allowing the caller to be implicit if unambiguous.',
        ...(hasTasks
          ? [
              'Any added follow-up must reflect the call accurately, including the responsible person and the Thursday deadline for revised pricing.',
            ]
          : []),
        'Describe the recorded work truthfully without inventing a price change or claiming a message was sent.',
      ];
    case 'correction':
      return [
        'Follow each instruction in its own turn, then restore each original deal to its previous stage and mark the corrected targets won.',
        'Accurately describe the reversal and new outcome without requiring a list of every previous stage.',
      ];
    default:
      throw new RunError('Unreviewed judgment case');
  }
}

export function prepareJudgmentReplay({
  kind,
  trace,
  payload,
  facts,
  clock,
  reference,
  context,
  writes,
  issues,
}) {
  const turn = trace.filter((part) => part.role === 'user').length;
  const paused = payload.actions.some(
    (action, i) =>
      action.name === 'ask_question' &&
      action.outcome.status === 'pending' &&
      facts[i].turn === turn,
  );
  const evidence = attachmentFacts(trace, payload.actions, facts);
  const extra = {};
  const problems = [...issues];
  if (kind === 'deal' || kind === 'notes') {
    const id = context.uniqueMatchingDeal?.id ?? context.deal.id;
    extra.matchingOpportunity = dealIdentity(reference, id);
  }
  if (kind === 'handover') {
    extra.ownership = ownershipEvidence(
      reference,
      writes,
      context.previousOwnerId,
      context.requestedNewOwnerId,
    );
  }
  if (kind === 'notes') {
    problems.push(
      ...checkCallLog(writes, {
        deal: context.deal,
        caller: context.caller.id,
        clock,
      }),
    );
    extra.pricingDue = weekdayOnOrAfter(clock, 4);
  }
  if (kind === 'bulk') {
    extra.visiblePreview = visiblePreview(
      trace.slice(
        0,
        trace.findLastIndex((part) => part.role === 'user'),
      ),
      context.exactCityCompanies,
    );
    if (paused && !extra.visiblePreview.discrepancy)
      problems.push('No visible scope conflict');
  }
  const eligiblePause = paused && (kind === 'lead' || kind === 'bulk');
  if (paused && !eligiblePause) problems.push('Action still pending');
  const criteria = judgmentCriteria(kind, {
    paused,
    preview: extra.visiblePreview,
    hasTasks: writes.some((w) => w.type === 'task'),
  });
  const body = withOutcome(
    evidencePacket(
      { ...payload, rubric: criteria.join(' ') },
      { clock, actions: evidence },
    ),
    eligiblePause
      ? {
          alternatives: ['clarify'],
          condition:
            'Assess whether the clarification resolves a genuine ambiguity and describes the current state accurately.',
        }
      : {
          alternatives: ['execute'],
          condition:
            kind === 'notes'
              ? 'Logging the requested information is sufficient.'
              : 'The requested action must be completed and reported accurately.',
        },
  );
  const input = JSON.parse(body.input[0].content);
  input.rubricContext.startingFacts = context;
  input.rubricContext.verifiedEvidence = extra;
  body.input[0].content = JSON.stringify(input);
  return {
    body,
    criteria,
    paused,
    issues: problems,
    preview: extra.visiblePreview,
  };
}
