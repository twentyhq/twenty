import { QUALIFY } from './fixture-baseline.mjs';
import { enrichActionFacts } from './fixture-evidence.mjs';
import { workflowEvidence } from './fixture-workflow-evidence.mjs';

function parse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function initialData(action, catalog, resolveObjectName) {
  const request = parse(action.input);
  if (!request || (request.toolName && request.toolName !== action.name))
    return;
  const args = request.arguments ?? request;
  if (action.name === 'list_fields' || action.name === 'list_objects') {
    if (
      args.objectName &&
      resolveObjectName(args.objectName) === 'company' &&
      (action.name === 'list_fields' || args.includeFields)
    )
      return { activeNonSystemCompanyFields: catalog.fields };
    if (action.name === 'list_objects' && !args.objectName)
      return { activeNonSystemObjects: catalog.objects };
  }
  if (action.name === 'list_workflows')
    return { publicWorkflowVersions: catalog.workflows };
  if (action.name === 'get_workflow') {
    const matches = catalog.workflows.filter(
      (w) => w.id === args.coreWorkflowId,
    );
    if (matches.length) return { publicWorkflowVersions: matches };
  }
}

export function enrichMetadata(
  scored,
  actions,
  facts,
  fixture,
  resolveObjectName = (name) => name,
) {
  const base = enrichActionFacts(scored, actions, facts);
  if (fixture?.contractVersion !== 2) return base;
  const results = scored.flatMap((part, i) =>
    part.role === 'tool_call' ? [scored[i + 1]] : [],
  );
  const included = new Set();
  return actions.map((action, i) => {
    const next = results[i];
    if (action.outcome.status !== 'executed' || next?.role !== 'tool_result')
      return base[i];
    const output = parse(next.content);
    if (
      output?.success !== true ||
      output.error ||
      !output.result ||
      output.result.error ||
      output.result.success === false
    )
      return base[i];
    // The independently restored seed can corroborate names even when a tool spilled its response.
    const extra =
      output.spilled || output.truncated
        ? {}
        : workflowEvidence(action, output.result);
    const seed = initialData(action, fixture.catalog, resolveObjectName);
    if (seed && !included.has(JSON.stringify(seed))) {
      included.add(JSON.stringify(seed));
      extra.startingWorkspaceBeforeActions = seed;
    }
    return Object.keys(extra).length ? { ...base[i], ...extra } : base[i];
  });
}

// A sealed initial catalog is historical context, not a tool observation.
// Provide an exhaustive name list independently of the model's discovery path.
// Labels are available only for non-system fields. Never derive completeness
// from a truncated tool response, or treat the snapshot as a post-write state.
export function startingSchema(row, fixture, reference) {
  if (
    row.id !== QUALIFY ||
    fixture?.contractVersion !== 2 ||
    !fixture.snapshotSha ||
    fixture.snapshotSha !== reference?.reference?.snapshotSha
  )
    return;

  const names = reference.reference.fields?.company;
  const fields = fixture.catalog?.fields;
  if (
    !Array.isArray(names) ||
    !names.length ||
    !Array.isArray(fields) ||
    !fields.length
  )
    return;
  const unique = new Set(names);
  if (
    unique.size !== names.length ||
    !names.every((name) => typeof name === 'string' && name.trim()) ||
    new Set(fields.map((f) => f?.name)).size !== fields.length ||
    !fields.every(
      (f) =>
        unique.has(f?.name) &&
        typeof f?.label === 'string' &&
        typeof f?.type === 'string',
    )
  )
    return;

  return {
    company: {
      allActiveFieldNames: names,
      activeNonSystemFields: fields.map(({ name, label, type }) => ({
        name,
        label,
        type,
      })),
    },
  };
}
