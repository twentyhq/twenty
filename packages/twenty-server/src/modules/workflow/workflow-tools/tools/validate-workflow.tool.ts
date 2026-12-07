import { z } from 'zod';

import {
  WorkflowVersionValidationException,
  WorkflowVersionValidationExceptionCode,
} from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import {
  type WorkflowToolContext,
  type WorkflowToolDependencies,
} from 'src/modules/workflow/workflow-tools/types/workflow-tool-dependencies.type';
import { type WorkflowTool } from 'src/modules/workflow/workflow-tools/types/workflow-tool.type';

const validateWorkflowSchema = z.object({
  coreWorkflowVersionId: z
    .string()
    .uuid()
    .describe('The core workflow version UUID to validate'),
});

type ValidateWorkflowInput = z.infer<typeof validateWorkflowSchema>;

type ValidateWorkflowToolDependencies = {
  coreWorkflowLifecycleService: Pick<
    WorkflowToolDependencies['coreWorkflowLifecycleService'],
    'validateCoreWorkflowVersion'
  >;
};

export const createValidateWorkflowTool = (
  deps: ValidateWorkflowToolDependencies,
  context: Pick<WorkflowToolContext, 'workspaceId'>,
) =>
  ({
    name: 'validate_workflow' as const,
    isReadOnly: true,
    description:
      'Check whether a workflow version can be activated, without activating it. Runs the exact check activation runs: graph topology (connections, reachability, branches, loops), per-step configuration, references to other objects, and variable references between steps. Succeeds when the version is ready; otherwise fails with the list of issues to fix. Either result can also list unresolvedVariables: variables that point at a value their step does not output, which activation allows but which are empty when the workflow runs, so fix them too. Does not modify the workflow.',
    inputSchema: validateWorkflowSchema,
    execute: async (parameters: ValidateWorkflowInput) => {
      try {
        const { blockingIssues, unresolvedVariableIssues } =
          await deps.coreWorkflowLifecycleService.validateCoreWorkflowVersion({
            workspaceId: context.workspaceId,
            coreWorkflowVersionId: parameters.coreWorkflowVersionId,
          });

        const unresolvedVariables = unresolvedVariableIssues.map(
          ({ message, stepId, hint }) => ({ message, stepId, hint }),
        );
        const unresolvedVariablesOutput =
          unresolvedVariables.length > 0 ? { unresolvedVariables } : {};

        if (blockingIssues.length > 0) {
          return {
            success: false,
            error: new WorkflowVersionValidationException(
              WorkflowVersionValidationExceptionCode.NON_ACTIVABLE_WORKFLOW_VERSION,
              blockingIssues,
            ).message,
            issues: blockingIssues.map(({ code, message, stepId }) => ({
              code,
              message,
              stepId,
            })),
            ...unresolvedVariablesOutput,
            message: `The workflow version has ${blockingIssues.length} issue(s) to fix before it can be activated.`,
          };
        }

        return {
          success: true,
          message:
            unresolvedVariables.length > 0
              ? `The workflow version can be activated, but ${unresolvedVariables.length} variable(s) point at a value their step does not output and will be empty when the workflow runs. Fix them before activating.`
              : 'The workflow version can be activated.',
          ...unresolvedVariablesOutput,
        };
      } catch (error) {
        return {
          success: false,
          error: error.message,
          message: `Failed to validate workflow: ${error.message}`,
        };
      }
    },
  }) satisfies WorkflowTool;
