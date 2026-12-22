import { isDefined } from '@/utils';
import {
  type ValidatableWorkflow,
  type ValidatableWorkflowStep,
  type WorkflowValidationIssue,
  type WorkflowValidationResult,
} from '@/workflow/validation/types/WorkflowValidation';
import { type WorkflowValidationBlockingLevelFilter } from '@/workflow/validation/types/WorkflowValidationBlockingLevelFilter';
import { buildWorkflowGraph } from '@/workflow/validation/utils/build-workflow-graph.util';
import { isWorkflowValidationIssueBlockingSave } from '@/workflow/validation/utils/is-workflow-validation-issue-blocking-save.util';
import { validateWorkflowExecutionPaths } from '@/workflow/validation/utils/validate-workflow-execution-paths.util';
import { validateWorkflowGraph } from '@/workflow/validation/utils/validate-workflow-graph.util';
import { validateWorkflowStepParams } from '@/workflow/validation/utils/validate-workflow-step-params.util';
import { validateWorkflowVariableReferences } from '@/workflow/validation/utils/validate-workflow-variable-references.util';

const buildResult = ({
  issues,
  blockingLevel,
}: {
  issues: WorkflowValidationIssue[];
  blockingLevel: WorkflowValidationBlockingLevelFilter;
}): WorkflowValidationResult => {
  const keptIssues =
    blockingLevel === 'SAVE'
      ? issues.filter(isWorkflowValidationIssueBlockingSave)
      : issues;
  const errors = keptIssues.filter((issue) => issue.severity === 'error');
  const warnings = keptIssues.filter((issue) => issue.severity === 'warning');

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
};

export const validateWorkflowStructure = (
  workflow: ValidatableWorkflow,
  {
    blockingLevel = 'ALL',
  }: { blockingLevel?: WorkflowValidationBlockingLevelFilter } = {},
): WorkflowValidationResult => {
  const issues: WorkflowValidationIssue[] = [];

  if (!isDefined(workflow.trigger)) {
    issues.push({
      severity: 'error',
      code: 'MISSING_TRIGGER',
      message: 'The workflow has no trigger.',
    });
  } else if (!isDefined(workflow.trigger.type)) {
    issues.push({
      severity: 'error',
      code: 'MISSING_TRIGGER_TYPE',
      message: 'The workflow trigger has no type.',
    });
  }

  const steps = workflow.steps ?? [];

  if (steps.length === 0) {
    issues.push({
      severity: 'error',
      code: 'NO_STEPS',
      message: 'The workflow has no steps.',
    });

    return buildResult({ issues, blockingLevel });
  }

  const stepsById = new Map<string, ValidatableWorkflowStep>(
    steps.map((step) => [step.id, step]),
  );

  const graph = buildWorkflowGraph(workflow);

  issues.push(...validateWorkflowGraph({ workflow, graph }));
  issues.push(...validateWorkflowExecutionPaths({ workflow, graph }));
  issues.push(...validateWorkflowStepParams(workflow));

  if (blockingLevel === 'ALL') {
    issues.push(
      ...validateWorkflowVariableReferences({ workflow, graph, stepsById }),
    );
  }

  return buildResult({ issues, blockingLevel });
};
