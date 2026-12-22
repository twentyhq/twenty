import {
  isNonEmptyArray,
  isNonEmptyString,
  isObject,
  isString,
} from '@sniptt/guards';

import { convertViewFilterOperandToCoreOperand, isDefined } from '@/utils';
import { TRIGGER_STEP_ID } from '@/workflow/constants/TriggerStepId';
import { stepFilterSchema } from '@/workflow/schemas/step-filter-schema';
import { getStepFilterOperands } from '@/workflow/utils/getStepFilterOperands';
import { isStandaloneVariableString } from '@/workflow/utils/isStandaloneVariableString';
import {
  joinVariablePath,
  parseVariablePath,
} from '@/workflow/utils/variable-path.util';
import {
  type ValidatableWorkflow,
  type ValidatableWorkflowStep,
  type ValidatableWorkflowTrigger,
  type WorkflowValidationIssue,
} from '@/workflow/validation/types/WorkflowValidation';
import { type WorkflowGraph } from '@/workflow/validation/utils/build-workflow-graph.util';
import { extractVariablesFromInput } from '@/workflow/validation/utils/extract-variables-from-input.util';
import { getVariablePathSuggestions } from '@/workflow/validation/utils/get-variable-path-suggestions.util';
import { canRunReadVariable } from '@/workflow/workflow-schema/utils/can-run-read-variable';
import { getCachedSortedSchemaKeys } from '@/workflow/workflow-schema/utils/get-cached-sorted-schema-keys';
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

const getStepsReferencingVariables = (
  workflow: ValidatableWorkflow,
): ValidatableWorkflowStep[] => {
  const triggerFilter = workflow.trigger?.settings?.filter;

  if (!isDefined(triggerFilter)) {
    return workflow.steps ?? [];
  }

  return [
    {
      id: TRIGGER_STEP_ID,
      name: workflow.trigger?.name ?? 'Trigger',
      type: workflow.trigger?.type ?? TRIGGER_STEP_ID,
      settings: { input: triggerFilter },
    },
    ...(workflow.steps ?? []),
  ];
};

const getStepFilters = (input: unknown): unknown[] =>
  isObject(input) && 'stepFilters' in input && Array.isArray(input.stepFilters)
    ? input.stepFilters
    : [];

const getStepFilterOperandIssues = ({
  step,
  stepFilter,
}: {
  step: Pick<ValidatableWorkflowStep, 'id' | 'name'>;
  stepFilter: unknown;
}): WorkflowValidationIssue[] => {
  if (
    !isObject(stepFilter) ||
    !('type' in stepFilter) ||
    !('operand' in stepFilter) ||
    !('stepOutputKey' in stepFilter) ||
    !isNonEmptyString(stepFilter.type) ||
    !isNonEmptyString(stepFilter.stepOutputKey)
  ) {
    return [];
  }

  // an operand outside the enum is already reported by the step schema
  const parsedOperand = stepFilterSchema.shape.operand.safeParse(
    stepFilter.operand,
  );

  if (!parsedOperand.success) {
    return [];
  }

  const operand = convertViewFilterOperandToCoreOperand(parsedOperand.data);

  if (!isDefined(operand)) {
    return [];
  }

  const supportedOperands = getStepFilterOperands({
    filterType: stepFilter.type,
    subFieldName:
      'compositeFieldSubFieldName' in stepFilter &&
      isString(stepFilter.compositeFieldSubFieldName)
        ? stepFilter.compositeFieldSubFieldName
        : undefined,
  });

  if (supportedOperands.includes(operand)) {
    return [];
  }

  return [
    {
      severity: 'error',
      code: 'STEP_FILTER_OPERAND_NOT_SUPPORTED',
      message: `Step "${step.name ?? step.id}" compares "${stepFilter.stepOutputKey}" with ${operand}, which a ${stepFilter.type} condition does not support: use one of ${supportedOperands.join(', ')}.`,
      stepId: step.id,
    },
  ];
};

const getTriggerFilterVariablePrefix = (
  trigger: ValidatableWorkflowTrigger | null | undefined,
): string => {
  if (trigger?.type === 'APP_EVENT') {
    return `${TRIGGER_STEP_ID}.properties`;
  }

  if (trigger?.type !== 'DATABASE_EVENT') {
    return TRIGGER_STEP_ID;
  }

  const eventName = trigger.settings?.eventName;
  const isRecordGone =
    isString(eventName) && /\.(deleted|destroyed)$/.test(eventName);

  return `${TRIGGER_STEP_ID}.properties.${isRecordGone ? 'before' : 'after'}`;
};

const getStepFilterIssues = ({
  step,
  stepFilter,
  variablePrefix,
}: {
  step: Pick<ValidatableWorkflowStep, 'id' | 'name'>;
  stepFilter: unknown;
  variablePrefix: string;
}): WorkflowValidationIssue[] => {
  if (!isObject(stepFilter) || !('stepOutputKey' in stepFilter)) {
    return [];
  }

  const { stepOutputKey } = stepFilter;

  if (!isNonEmptyString(stepOutputKey)) {
    return [];
  }

  if (!isStandaloneVariableString(stepOutputKey)) {
    return [
      {
        severity: 'error',
        code: 'STEP_FILTER_NOT_A_VARIABLE',
        message: `Step "${step.name ?? step.id}" has a condition on "${stepOutputKey}", which is compared as the literal text "${stepOutputKey}", not read from a variable: set stepOutputKey to a variable such as "{{${variablePrefix}.${stepOutputKey}}}".`,
        stepId: step.id,
      },
    ];
  }

  const subFieldName =
    'compositeFieldSubFieldName' in stepFilter
      ? stepFilter.compositeFieldSubFieldName
      : undefined;
  const [variable] = extractVariablesFromInput(stepOutputKey);

  if (!isNonEmptyString(subFieldName) || !isDefined(variable)) {
    return [];
  }

  const pathSegments = parseVariablePath(variable);

  // the sub-field a filter names is the last segment of its variable, as the builder writes it
  if (pathSegments[pathSegments.length - 1] === subFieldName) {
    return [];
  }

  return [
    {
      severity: 'error',
      code: 'STEP_FILTER_SUB_FIELD_NOT_IN_VARIABLE',
      message: `Step "${step.name ?? step.id}" has a condition on sub-field "${subFieldName}" that reads "${stepOutputKey}", so it compares the whole value rather than that sub-field: set stepOutputKey to "{{${variable}.${subFieldName}}}".`,
      stepId: step.id,
    },
  ];
};

const MAX_ISSUES_WITH_SUGGESTED_PATHS = 100;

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
  let pathNotFoundIssueCount = 0;

  for (const step of getStepsReferencingVariables(workflow)) {
    const variablePrefix =
      step.id === TRIGGER_STEP_ID
        ? getTriggerFilterVariablePrefix(workflow.trigger)
        : '<step-id>';

    issues.push(
      ...getStepFilters(step.settings?.input).flatMap((stepFilter) => [
        ...getStepFilterIssues({ step, stepFilter, variablePrefix }),
        ...getStepFilterOperandIssues({ step, stepFilter }),
      ]),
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

      const pathNotFoundIssues = validateVariablePathAgainstOutputSchema({
        step,
        variable,
        pathSegments,
        referencedStepId,
        isTriggerReference,
        trigger: workflow.trigger,
        stepsById,
        shouldSuggestPaths:
          pathNotFoundIssueCount < MAX_ISSUES_WITH_SUGGESTED_PATHS,
      });

      pathNotFoundIssueCount += pathNotFoundIssues.length;
      issues.push(...pathNotFoundIssues);
    }
  }

  return issues;
};

const validateVariablePathAgainstOutputSchema = ({
  step,
  variable,
  pathSegments,
  referencedStepId,
  isTriggerReference,
  trigger,
  stepsById,
  shouldSuggestPaths,
}: {
  step: ValidatableWorkflowStep;
  variable: string;
  pathSegments: string[];
  referencedStepId: string;
  isTriggerReference: boolean;
  trigger: ValidatableWorkflow['trigger'];
  stepsById: Map<string, ValidatableWorkflowStep>;
  shouldSuggestPaths: boolean;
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
    getCachedSortedSchemaKeys(outputSchema).length === 0;

  if (!isDefined(outputSchema) || isEmptyOutputSchema) {
    return [];
  }

  const resolved = resolveVariablePathInOutputSchema({
    schema: outputSchema,
    propertyPath,
  });

  if (!resolved.found || !canRunReadVariable(variable)) {
    const issue: WorkflowValidationIssue = {
      severity: 'error',
      code: 'VARIABLE_PATH_NOT_FOUND',
      message: `Step "${step.name ?? step.id}" references variable "{{${variable}}}" but the path "${propertyPath.join('.')}" was not found in the output of step "${referencedStepId}".`,
      stepId: step.id,
      path: variable,
    };

    if (!shouldSuggestPaths) {
      return [issue];
    }

    const suggestions = resolved.found
      ? [joinReadableVariablePath(pathSegments)]
      : getVariablePathSuggestions({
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
        ...issue,
        ...(isDefined(hint) ? { hint } : {}),
        ...(isNonEmptyArray(suggestions) ? { suggestions } : {}),
        ...(isNonEmptyArray(availablePaths) ? { availablePaths } : {}),
      },
    ];
  }

  return [];
};

const joinReadableVariablePath = (pathSegments: string[]): string => {
  const variable = joinVariablePath(pathSegments);

  return canRunReadVariable(variable)
    ? variable
    : [
        joinVariablePath(pathSegments.slice(0, -1)),
        `[${pathSegments[pathSegments.length - 1]}]`,
      ].join('.');
};

const MAX_AVAILABLE_PATHS = 20;

const collectAvailablePaths = (
  outputSchema: unknown,
  referencedStepId: string,
): string[] =>
  collectOutputSchemaVariablePaths(outputSchema)
    .slice(0, MAX_AVAILABLE_PATHS)
    .map((path) => `${referencedStepId}.${path}`);
