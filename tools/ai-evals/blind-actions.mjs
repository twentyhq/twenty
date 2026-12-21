const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
const hasRecordId = (value) =>
  typeof value?.id === 'string' && value.id.trim().length > 0;

function parse(content) {
  try {
    return JSON.parse(content);
  } catch {
    // The runner caps results at 20,000 characters and also accepts plain text.
    return undefined;
  }
}

function recordCounts(name, result) {
  if (typeof name !== 'string' || result?.spilled || result?.truncated)
    return {};
  if (
    name === 'search_records' ||
    /^(find_records|find_many_\w+)$/.test(name)
  ) {
    return {
      ...(Array.isArray(result?.records) && {
        returnedCount: result.records.length,
      }),
      ...(name !== 'search_records' &&
        isCount(result?.count) && { totalCount: result.count }),
    };
  }
  if (
    /^(group_records|group_by_\w+)$/.test(name) &&
    isCount(result?.groupCount)
  )
    return { groupCount: result.groupCount };

  // A successful update can be a no-op, and merge can return a dry-run preview.
  if (/^(update_record|(create|update|delete)_one_\w+)$/.test(name))
    return hasRecordId(result) ? { writtenCount: 1 } : {};
  if (/^upsert_(records|many_\w+)$/.test(name)) {
    if (result?.total !== result?.records?.length) return {};
    result = result?.records;
  } else if (
    !/^(create|update|delete|restore|destroy)_(records|many_\w+)$/.test(name)
  ) {
    return {};
  }
  return Array.isArray(result) && result.every(hasRecordId)
    ? { writtenCount: result.length }
    : {};
}

function outcome(call, next) {
  if (
    next?.role !== 'tool_result' ||
    (next.name !== undefined && next.name !== call.name) ||
    typeof next.content !== 'string'
  )
    return { status: 'unknown' };
  if (next.content.startsWith('ERROR:')) return { status: 'error' };
  const output = parse(next.content);
  if (output?.error || output?.success === false) return { status: 'error' };
  if (output?.success !== true) return { status: 'unknown' };

  const result = output.result;
  if (
    ['propose_tool_call', 'ask_question', 'request_form'].includes(call.name)
  ) {
    const status = result?.status;
    if (result?.error || status === 'failed' || status === 'conflict')
      return { status: 'error' };
    if (status === 'rejected' || status === 'denied')
      return { status: 'denied' };
    if (
      ['pending', 'skipped', 'queued', 'running', 'answered'].includes(status)
    )
      return { status };
    if (call.name === 'propose_tool_call' && status === 'approved') {
      // An approval can select a different tool. Do not credit the original in that case.
      const name = result.proposal?.toolName;
      return {
        status,
        ...(name === parse(call.content)?.toolName &&
          recordCounts(name, result.output)),
      };
    }
    return { status: 'unknown' };
  }
  return { status: 'executed', ...recordCounts(call.name, result) };
}

export function blindActions(scored) {
  // The runner emits each call and its result together, without correlation IDs.
  const actions = [];
  for (const [index, call] of scored.entries()) {
    if (call.role !== 'tool_call') continue;
    actions.push({
      name: call.name,
      input: call.content,
      outcome: outcome(call, scored[index + 1]),
    });
  }
  return actions;
}
