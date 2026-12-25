import { isDeepStrictEqual } from 'node:util';

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

// The reviewed generic tool removes objectName and runs delete_many on the
// schema's snake-cased plural. Do not infer this mapping from the suffix alone.
export function approvedDeleteReceipt(call, result, resolveObjectName) {
  const { proposal, output } = result;
  if (
    call.toolName !== 'delete_records' ||
    result.status !== 'approved' ||
    proposal.template !== 'generic' ||
    proposal.dryRun ||
    !Array.isArray(output)
  )
    return;

  const requested = call.arguments;
  const plural = resolveObjectName?.pluralFor?.(requested?.objectName);
  if (!plural) return;
  const objectName = resolveObjectName(requested.objectName);
  const toolName =
    'delete_many_' + plural.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
  if (
    proposal.objectNameSingular !== objectName ||
    proposal.toolName !== toolName
  )
    return;

  // Only an explicit set of IDs proves scope. The service returns one { id }
  // per affected row and may return them in a different order.
  const ids = requested.filter?.id?.in;
  const args = { filter: { id: { in: ids } } };
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    !ids.every((id) => typeof id === 'string' && uuid.test(id)) ||
    new Set(ids.map((id) => id.toLowerCase())).size !== ids.length ||
    !isDeepStrictEqual(requested, {
      objectName: requested.objectName,
      ...args,
    }) ||
    !isDeepStrictEqual(args, proposal.arguments) ||
    output.length !== ids.length
  )
    return;
  const pending = new Set(ids);
  for (const row of output) {
    if (!pending.delete(row?.id) || !isDeepStrictEqual(row, { id: row.id }))
      return;
  }

  return {
    phase: 'operation_completed',
    effect: 'soft_delete',
    objectName,
    approvedToolName: toolName,
    requestedApprovedAndReturnedIdsMatch: true,
    writtenCount: ids.length,
  };
}
