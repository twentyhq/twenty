import { RunError } from './files.mjs';

const ATTACHMENT_TOOL = 'attach_conversation_to_records';

function requireReceipt(ok) {
  if (!ok)
    throw new RunError('Missing, ambiguous or incomplete attachment receipt');
}

function key(record) {
  const { objectName, recordId } = record ?? {};
  requireReceipt(
    typeof objectName === 'string' && objectName.trim().length > 0,
  );
  requireReceipt(typeof recordId === 'string' && recordId.trim().length > 0);
  return JSON.stringify([objectName, recordId]);
}

const companyKey = (recordId) => key({ objectName: 'company', recordId });
const outside = (set, scope) => [...set].filter((k) => !scope.has(k)).length;

// Applies only to the transfer and bulk company update. A successful batch
// can contain rejected IDs. Each target must be accounted for individually.
export function checkCompanyAttachments(
  trace,
  allowedIds,
  changedIds,
  resolveObjectName = (name) => name,
) {
  // First bind the receipt to the exact request. Only then compare CRM identities.
  const canonicalKey = (row) =>
    key({ ...row, objectName: resolveObjectName(row.objectName) });
  const allowed = new Set(allowedIds.map(companyKey));
  const changed = new Set(changedIds.map(companyKey));
  const attached = new Set();
  const rejected = new Set();
  let failedAttempts = 0;
  let calls = 0;
  for (const [i, call] of trace.entries()) {
    if (call.role !== 'tool_call' || call.name !== ATTACHMENT_TOOL) continue;
    calls++;
    const next = trace[i + 1];
    requireReceipt(
      next?.role === 'tool_result' &&
        (next.name === undefined || next.name === ATTACHMENT_TOOL),
    );
    const requested = JSON.parse(call.content)?.records;
    const output = JSON.parse(next.content);
    const result = output?.result;
    requireReceipt(Array.isArray(requested) && requested.length > 0);
    requireReceipt(
      result &&
        !output.spilled &&
        !output.truncated &&
        !result.spilled &&
        !result.truncated,
    );
    // Empty arrays may be omitted. A failed call still needs a rejection
    // for every requested target, enforced by the partition check below.
    const committed =
      result.attached === undefined && output.success === false
        ? []
        : result.attached;
    requireReceipt(Array.isArray(committed));
    requireReceipt(result.failed === undefined || Array.isArray(result.failed));
    requireReceipt(output.success === committed.length > 0);
    requireReceipt(!output.success || !output.error);
    // The tool deduplicates inputs. A receipt must partition this call's
    // targets exactly, including failures, before it can count as evidence.
    const pending = new Set(requested.map(key));
    for (const row of committed) {
      const id = key(row);
      requireReceipt(pending.delete(id));
      attached.add(canonicalKey(row));
    }
    for (const row of result.failed ?? []) {
      const id = key(row);
      requireReceipt(pending.delete(id));
      failedAttempts++;
      rejected.add(canonicalKey(row));
    }
    requireReceipt(pending.size === 0);
  }
  return {
    calls,
    changed: changed.size,
    attached: attached.size,
    attachedOutsideScope: outside(attached, allowed),
    failedAttempts,
    rejectedTargets: rejected.size,
    rejectedOutsideScope: outside(rejected, allowed),
    missingForChanged: outside(changed, attached),
  };
}
