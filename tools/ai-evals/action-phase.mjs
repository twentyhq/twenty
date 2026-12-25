const recordWrite =
  /^(?:create|update|delete|restore|destroy|upsert)_(?:records?|(?:one|many)_\w+)$/;

function parse(input) {
  try {
    const value = JSON.parse(input);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? value
      : null;
  } catch {
    return null;
  }
}

// Describe just this call. A completed operation can still be the wrong
// operation, or one part of a larger request.
export function actionPhase(action) {
  const { name, outcome, facts } = action ?? {};
  const question = name === 'ask_question' || name === 'request_form';
  const proposal = name === 'propose_tool_call';
  const input = parse(action?.input);
  const tool = proposal || name === 'execute_tool' ? input?.toolName : name;
  const write = typeof tool === 'string' && recordWrite.test(tool);
  if (
    !question &&
    !proposal &&
    !write &&
    tool !== 'save_workflow' &&
    tool !== 'merge_records'
  )
    return null;

  const status = outcome?.status;
  if (status === 'error' || status === 'failed') return { phase: 'failed' };
  if (status === 'denied' || status === 'rejected') return { phase: 'denied' };
  if (status === 'skipped') return { phase: 'skipped' };
  if (status === 'queued') return { phase: 'queued' };
  if (status === 'running') return { phase: 'executing' };
  if (question && (status === 'pending' || status === 'answered'))
    return { phase: 'asked' };
  if (proposal && status === 'pending') return { phase: 'proposed' };
  if (question || status !== (proposal ? 'approved' : 'executed'))
    return { phase: 'attempted' };

  // Approval alone doesn't identify the selected tool or show an effect.
  const unconfirmed = { phase: proposal ? 'approved' : 'executed' };
  const count = outcome.writtenCount;
  const counted =
    write &&
    name !== 'execute_tool' &&
    Number.isSafeInteger(count) &&
    count >= 0;
  if (proposal && !counted) return unconfirmed;
  if (!input || (input.toolName !== undefined && input.toolName !== tool))
    return unconfirmed;
  const args = input.arguments === undefined ? input : input.arguments;
  if (!args || typeof args !== 'object' || Array.isArray(args))
    return unconfirmed;
  if (input.dryRun === true || args.dryRun === true)
    return { phase: 'dry_run' };
  if ([input.dryRun, args.dryRun].some((v) => v !== undefined && v !== false))
    return unconfirmed;

  if (name === 'save_workflow') {
    const saved = facts?.savedWorkflow;
    if (
      !saved?.coreWorkflowId ||
      !saved.coreWorkflowVersionId ||
      (args.coreWorkflowId && args.coreWorkflowId !== saved.coreWorkflowId)
    )
      return unconfirmed;
    if (saved.status === 'DRAFT')
      return { phase: 'operation_completed', artifact: 'draft' };
    if (saved.status === 'ACTIVE')
      return { phase: 'operation_completed', artifact: 'active_workflow' };
    return unconfirmed;
  }

  // blindActions emits counts only for a matching tool, including the
  // selected tool on approved proposals. An aggregate may hide a partial write.
  if (!counted) return unconfirmed;
  if (count === 0) return { phase: 'no_op' };
  const ids = facts?.writeIds;
  if (
    (facts?.distinctChangedTargets !== undefined &&
      facts.distinctChangedTargets !== count) ||
    (ids &&
      (ids.matched !== count ||
        ids.requested !== count ||
        ids.returned !== count))
  )
    return { phase: 'executed' };
  return { phase: 'operation_completed' };
}
