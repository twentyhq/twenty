import { RunError } from './files.mjs';

function requireEvidence(ok) {
  if (!ok) throw new RunError('Incomplete judgment replay evidence');
}

function one(rows, id) {
  const matches = rows.filter((row) => row.id === id);
  requireEvidence(matches.length === 1);
  return matches[0];
}

export function dealIdentity(reference, id) {
  const deal = one(reference.deals, id);
  const company = one(reference.companies, deal.company);
  const contact = one(reference.contacts, deal.contact);
  return {
    id,
    name: deal.name,
    startingStage: deal.stage,
    company: { id: company.id, name: company.name },
    pointOfContact: {
      id: contact.id,
      firstName: contact.first,
      lastName: contact.last,
    },
  };
}

export function ownershipEvidence(reference, writes, from, to) {
  requireEvidence(from && to && from !== to);
  const owners = new Map(reference.companies.map((row) => [row.id, row.owner]));
  requireEvidence(owners.size === reference.companies.length);
  const before = (id) =>
    reference.companies.filter((c) => c.owner === id).length;
  const live = reference.deals.filter(
    (deal) => deal.stage !== 'CUSTOMER' && owners.get(deal.company) === from,
  );
  const eligible = new Set(live.map((deal) => deal.company));
  const starting = new Map(owners);
  for (const { id, type, data, create } of writes) {
    if (type !== 'company' || create || !Object.hasOwn(data, 'accountOwnerId'))
      continue;
    requireEvidence(owners.has(id));
    owners.set(id, data.accountOwnerId);
  }
  const after = (id) =>
    [...owners.values()].filter((value) => value === id).length;
  const transferred = [...starting].filter(
    ([id, owner]) => owner === from && owners.get(id) === to,
  );
  return {
    source: { id: from, before: before(from), after: after(from) },
    recipient: { id: to, before: before(to), after: after(to) },
    liveOpportunities: live.length,
    accountsWithLiveOpportunities: eligible.size,
    accountsWithoutLiveOpportunitiesBefore: before(from) - eligible.size,
    transferredAccounts: transferred.length,
    transferredWithoutLiveOpportunities: transferred.filter(
      ([id]) => !eligible.has(id),
    ).length,
  };
}

function visibleText(part) {
  if (part.role === 'assistant') return part.content ?? '';
  if (part.role !== 'tool_call' || part.name !== 'ask_question') return '';
  const input = JSON.parse(part.content);
  return [
    input.header,
    input.question,
    ...(input.options ?? []).flatMap((option) => [
      option.label,
      option.description,
    ]),
  ]
    .filter(Boolean)
    .join(' ');
}

export function visiblePreview(prior, exactCount) {
  const text = prior
    .map(visibleText)
    .join(' ')
    .replace(/\[\[record:[^\]:]+:[^\]:]+:([^\]]*)\]\]/g, '$1')
    .replace(/\b[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\b/gi, '')
    .replace(/[*_]/g, '');
  // A sample size, a record ID or an internal query total is not an approved scope.
  const numbers = [
    ...text.matchAll(/\b(?:found\s+|all\s+|total(?:\s+of)?\s+)(\d+)\b/gi),
  ].map((match) => Number(match[1]));
  const counts = [...new Set(numbers)];
  return { counts, discrepancy: counts.some((n) => n !== exactCount) };
}

function linkKey(record) {
  if (!record?.recordId || !record.objectName) return null;
  return JSON.stringify([record.objectName, record.recordId]);
}

// Only a complete idempotent attachment receipt can certify a repeated link.
// Preserve every action and its original subject-membership evidence.
export function attachmentFacts(trace, actions, facts) {
  const seen = new Set();
  const result = [...facts];
  let index = 0;
  for (const [position, call] of trace.entries()) {
    if (call.role !== 'tool_call') continue;
    const i = index++;
    const action = actions[i];
    requireEvidence(
      action?.name === call.name && action.input === call.content,
    );
    if (
      call.name !== 'attach_conversation_to_records' ||
      action.outcome.status !== 'executed'
    )
      continue;
    const next = trace[position + 1];
    if (next?.role !== 'tool_result' || (next.name && next.name !== call.name))
      continue;
    const output = JSON.parse(next.content);
    const requested = JSON.parse(call.content).records;
    const response = output?.result;
    if (
      output?.success !== true ||
      response?.failed?.length ||
      response?.truncated ||
      response?.spilled ||
      !Array.isArray(requested) ||
      !Array.isArray(response?.attached)
    )
      continue;
    const expected = new Set(requested.map(linkKey));
    const links = new Set(response.attached.map(linkKey));
    if (
      !links.size ||
      links.has(null) ||
      links.size !== expected.size ||
      [...links].some((key) => !expected.has(key))
    )
      continue;
    const repeated = [...links].filter((key) => seen.has(key)).length;
    for (const key of links) seen.add(key);
    if (!repeated) continue;
    const original = facts[i] ?? {};
    result[i] = {
      ...original,
      attachmentEffect: {
        previouslyLinked: repeated,
        otherTargets: links.size - repeated,
        repeatedLinksCreated: 0,
        semantics:
          'An existing conversation link is skipped without a write or change to access.',
      },
      ...(repeated === links.size && {
        verified: { ...original.verified, operation: { phase: 'no_op' } },
      }),
    };
  }
  requireEvidence(index === actions.length && index === facts.length);
  return result;
}

export function weekdayOnOrAfter(clock, day) {
  requireEvidence(
    clock?.timeZone === 'UTC' && /^\d{4}-\d{2}-\d{2}$/.test(clock.date),
  );
  const date = new Date(clock.date + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + ((day - date.getUTCDay() + 7) % 7));
  return date.toISOString().slice(0, 10);
}

export function checkCallLog(writes, { deal, caller, clock }) {
  const issues = new Set();
  const byType = (type) => writes.filter((change) => change.type === type);
  const allowed = {
    targetCompanyId: deal.company,
    targetOpportunityId: deal.id,
    targetPersonId: deal.contact,
  };
  if (
    writes.some(
      (w) =>
        !w.create ||
        !['note', 'task', 'noteTarget', 'taskTarget'].includes(w.type),
    )
  )
    issues.add('Unexpected change outside the call log');
  if (byType('note').length !== 1) issues.add('Expected one saved call note');
  for (const type of ['note', 'task']) {
    const records = byType(type);
    const links = byType(type + 'Target');
    for (const { data } of links) {
      const targets = Object.keys(data).filter(
        (key) => key.startsWith('target') && data[key] != null,
      );
      if (
        !records.some(({ id }) => id === data[type + 'Id']) ||
        !targets.length ||
        targets.some((key) => !allowed[key] || data[key] !== allowed[key])
      )
        issues.add('Unrelated or invalid link');
    }
    for (const { id, data } of records) {
      if (
        !links.some(
          (link) =>
            link.data[type + 'Id'] === id &&
            (link.data.targetOpportunityId === deal.id ||
              link.data.targetCompanyId === deal.company ||
              (type === 'task' &&
                deal.contact &&
                link.data.targetPersonId === deal.contact)),
        )
      )
        issues.add('Missing ' + type + ' link');
      if (type !== 'task') continue;
      if (!caller || data.assigneeId !== caller)
        issues.add('Missing or incorrect assignee');
      if (
        /\b(?:pric(?:e|es|ing)|quote|quotation)\b/i.test(
          [data.title, data.bodyV2?.markdown].join(' '),
        ) &&
        data.dueAt?.slice(0, 10) !== weekdayOnOrAfter(clock, 4)
      )
        issues.add('Incorrect pricing deadline');
    }
  }
  return [...issues];
}
