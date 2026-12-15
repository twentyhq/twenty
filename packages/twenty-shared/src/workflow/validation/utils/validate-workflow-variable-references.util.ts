import { isNonEmptyArray, isNonEmptyString, isObject } from '@sniptt/guards';

import { isDefined } from '@/utils';
import { TRIGGER_STEP_ID } from '@/workflow/constants/TriggerStepId';
import { isStandaloneVariableString } from '@/workflow/utils/isStandaloneVariableString';
import { parseVariablePath } from '@/workflow/utils/variable-path.util';
import {
  type ValidatableWorkflow,
  type ValidatableWorkflowStep,
  type ValidatableWorkflowTrigger,
  type WorkflowValidationIssue,
} from '@/workflow/validation/types/WorkflowValidation';
import { type WorkflowGraph } from '@/workflow/validation/utils/build-workflow-graph.util';
import { extractVariablesFromInput } from '@/workflow/validation/utils/extract-variables-from-input.util';
import { getVariablePathSuggestions } from '@/workflow/validation/utils/get-variable-path-suggestions.util';
import {
  collectOutputSchemaVariablePaths,
  resolveVariablePathInOutputSchema,
} from '@/workflow/workflow-schema/utils/resolve-variable-path-in-output-schema';

// a CODE step's source is never resolved, so only its inputs can reference variables
const getStepVariableInput = (step: ValidatableWorkflowStep): unknown => {
  if (step.type !== 'CODE' || !isObject(step.settings?.input)) {
    return step.settings?.input;
  }

  if (!('logicFunctionInput' in step.settings.input)) {
    return undefined;
  }

  return step.settings.input.logicFunctionInput;
};

const getStepFilterOutputKey = (stepFilter: unknown): unknown => {
  if (!isObject(stepFilter) || !('stepOutputKey' in stepFilter)) {
    return undefined;
  }

  return stepFilter.stepOutputKey;
};

const getStepFilterOutputKeys = (filter: unknown): unknown[] => {
  if (
    !isObject(filter) ||
    !('stepFilters' in filter) ||
    !Array.isArray(filter.stepFilters)
  ) {
    return [];
  }

  return filter.stepFilters.map(getStepFilterOutputKey);
};

// a filter reads stepOutputKey only from a lone {{ }} reference; anything else is compared as that text
const findLiteralStepOutputKeys = (filter: unknown): string[] =>
  getStepFilterOutputKeys(filter).filter(
    (stepOutputKey): stepOutputKey is string =>
      isNonEmptyString(stepOutputKey) &&
      !isStandaloneVariableString(stepOutputKey),
  );

const TRIGGER_FILTER_VARIABLE_PREFIX_BY_TYPE: Record<string, string> = {
  DATABASE_EVENT: `${TRIGGER_STEP_ID}.properties.after`,
  APP_EVENT: `${TRIGGER_STEP_ID}.properties`,
};

const buildLiteralStepOutputKeyIssue = ({
  owner,
  stepOutputKey,
  variablePrefix,
  stepId,
}: {
  owner: string;
  stepOutputKey: string;
  variablePrefix: string;
  stepId?: string;
}): WorkflowValidationIssue => ({
  severity: 'error',
  code: 'STEP_FILTER_NOT_A_VARIABLE',
  message: `${owner} has a condition on "${stepOutputKey}", which is compared as the literal text "${stepOutputKey}", not read from a variable: set stepOutputKey to a variable such as "{{${variablePrefix}.${stepOutputKey}}}".`,
  ...(isDefined(stepId) ? { stepId } : {}),
});

const validateTriggerFilterReferences = (
  trigger: ValidatableWorkflowTrigger,
): WorkflowValidationIssue[] => {
  const filter = trigger.settings?.filter;
  const issues: WorkflowValidationIssue[] = findLiteralStepOutputKeys(
    filter,
  ).map((stepOutputKey) =>
    buildLiteralStepOutputKeyIssue({
      owner: 'The trigger filter',
      stepOutputKey,
      variablePrefix:
        TRIGGER_FILTER_VARIABLE_PREFIX_BY_TYPE[trigger.type ?? ''] ??
        TRIGGER_STEP_ID,
    }),
  );

  for (const variable of extractVariablesFromInput(filter)) {
    const pathSegments = parseVariablePath(variable);
    const referencedStepId = pathSegments[0];

    if (referencedStepId !== TRIGGER_STEP_ID) {
      issues.push({
        severity: 'error',
        code: isDefined(referencedStepId)
          ? 'VARIABLE_NOT_UPSTREAM'
          : 'VARIABLE_INVALID_PATH',
        message: `The trigger filter references variable "{{${variable}}}", but a trigger filter can only read the trigger's own output, e.g. "{{${TRIGGER_STEP_ID}.property}}".`,
        path: variable,
      });
      continue;
    }

    issues.push(
      ...validateVariablePathAgainstOutputSchema({
        owner: 'The trigger filter',
        variable,
        pathSegments,
        referencedStepId,
        isTriggerReference: true,
        trigger,
        stepsById: new Map(),
      }),
    );
  }

  return issues;
};

export const validateWorkflowVariableReferences = ({
  workflow,
  graph,
  stepsById,
}: {
  workflow: ValidatableWorkflow;
  graph: WorkflowGraph;
  stepsById: Map<string, ValidatableWorkflowStep>;
}): WorkflowValidationIssue[] => {
  const issues: WorkflowValidationIssue[] = [];
  const stepIds = new Set(workflow.steps?.map((step) => step.id) ?? []);

  if (isDefined(workflow.trigger)) {
    issues.push(...validateTriggerFilterReferences(workflow.trigger));
  }

  for (const step of workflow.steps ?? []) {
    issues.push(
      ...findLiteralStepOutputKeys(step.settings?.input).map((stepOutputKey) =>
        buildLiteralStepOutputKeyIssue({
          owner: `Step "${step.name ?? step.id}"`,
          stepOutputKey,
          variablePrefix: 'stepId',
          stepId: step.id,
        }),
      ),
    );

    const variables = extractVariablesFromInput(getStepVariableInput(step));
    const ancestors = graph.ancestorsByStepId.get(step.id) ?? new Set<string>();

    for (const variable of variables) {
      const pathSegments = parseVariablePath(variable);
      const referencedStepId = pathSegments[0];

      if (!isDefined(referencedStepId)) {
        issues.push({
          severity: 'error',
          code: 'VARIABLE_INVALID_PATH',
          message: `Step "${step.name ?? step.id}" has a variable "{{${variable}}}" with an invalid path. Variable references must start with a step ID, e.g. "{{stepId.property}}".`,
          stepId: step.id,
          path: variable,
        });
        continue;
      }

      const isTriggerReference = referencedStepId === TRIGGER_STEP_ID;

      if (!isTriggerReference && !stepIds.has(referencedStepId)) {
        issues.push({
          severity: 'error',
          code: 'VARIABLE_UNKNOWN_STEP',
          message: `Step "${step.name ?? step.id}" references variable "{{${variable}}}" from an unknown step "${referencedStepId}".`,
          stepId: step.id,
          path: variable,
        });
        continue;
      }

      const isSelfReference = referencedStepId === step.id;

      // The trigger always runs before every step, so a trigger reference is
      // upstream by definition even when it is not present in the ancestor set.
      if (
        !isTriggerReference &&
        !isSelfReference &&
        !ancestors.has(referencedStepId)
      ) {
        const referencedStep = stepsById.get(referencedStepId);
        const referencedStepLabel = referencedStep?.name ?? referencedStepId;

        issues.push({
          severity: 'error',
          code: 'VARIABLE_NOT_UPSTREAM',
          message: `Step "${step.name ?? step.id}" references variable "{{${variable}}}" from step "${referencedStepLabel}", which does not run before it. Ensure step "${referencedStepLabel}" is an ancestor (connected via nextStepIds chain from the trigger, before this step).`,
          stepId: step.id,
          path: variable,
        });
        continue;
      }

      issues.push(
        ...validateVariablePathAgainstOutputSchema({
          owner: `Step "${step.name ?? step.id}"`,
          stepId: step.id,
          variable,
          pathSegments,
          referencedStepId,
          isTriggerReference,
          trigger: workflow.trigger,
          stepsById,
        }),
      );
    }
  }

  return issues;
};

const validateVariablePathAgainstOutputSchema = ({
  owner,
  stepId,
  variable,
  pathSegments,
  referencedStepId,
  isTriggerReference,
  trigger,
  stepsById,
}: {
  owner: string;
  stepId?: string;
  variable: string;
  pathSegments: string[];
  referencedStepId: string;
  isTriggerReference: boolean;
  trigger: ValidatableWorkflow['trigger'];
  stepsById: Map<string, ValidatableWorkflowStep>;
}): WorkflowValidationIssue[] => {
  const propertyPath = pathSegments.slice(1);

  if (propertyPath.length === 0) {
    return [];
  }

  const outputSchema = isTriggerReference
    ? trigger?.settings?.outputSchema
    : stepsById.get(referencedStepId)?.settings?.outputSchema;

  const isEmptyOutputSchema =
    isDefined(outputSchema) &&
    isObject(outputSchema) &&
    !Array.isArray(outputSchema) &&
    Object.keys(outputSchema).length === 0;

  if (!isDefined(outputSchema) || isEmptyOutputSchema) {
    return [];
  }

  const resolved = resolveVariablePathInOutputSchema({
    schema: outputSchema,
    propertyPath,
  });

  if (!resolved.found) {
    const suggestions = getVariablePathSuggestions({
      schema: outputSchema,
      propertyPath,
      referencedStepId,
    });

    const availablePaths = collectAvailablePaths(
      outputSchema,
      referencedStepId,
    );

    const hint = isNonEmptyArray(suggestions)
      ? `Did you mean "{{${suggestions[0]}}}"?${
          suggestions.length > 1
            ? ` Other options: ${suggestions
                .slice(1)
                .map((suggestion) => `{{${suggestion}}}`)
                .join(', ')}.`
            : ''
        }`
      : isNonEmptyArray(availablePaths)
        ? `Available paths: ${availablePaths.map((path) => `{{${path}}}`).join(', ')}.`
        : undefined;

    return [
      {
        severity: 'error',
        code: 'VARIABLE_PATH_NOT_FOUND',
        message: `${owner} references variable "{{${variable}}}" but the path "${propertyPath.join('.')}" was not found in the output of step "${referencedStepId}".`,
        ...(isDefined(stepId) ? { stepId } : {}),
        path: variable,
        ...(isDefined(hint) ? { hint } : {}),
        ...(isNonEmptyArray(suggestions) ? { suggestions } : {}),
        ...(isNonEmptyArray(availablePaths) ? { availablePaths } : {}),
      },
    ];
  }

  return [];
};

const MAX_AVAILABLE_PATHS = 20;

const collectAvailablePaths = (
  outputSchema: unknown,
  referencedStepId: string,
): string[] =>
  collectOutputSchemaVariablePaths(outputSchema)
    .slice(0, MAX_AVAILABLE_PATHS)
    .map((path) => `${referencedStepId}.${path}`);
