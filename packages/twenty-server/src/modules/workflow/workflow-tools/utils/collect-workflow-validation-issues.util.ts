import { WorkflowVersionValidationException } from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';

export type WorkflowValidationIssueOutput = {
  code: string;
  message: string;
  stepId?: string;
};

export const collectWorkflowValidationIssues = async (
  validate: () => Promise<unknown>,
): Promise<WorkflowValidationIssueOutput[]> => {
  try {
    await validate();

    return [];
  } catch (error) {
    if (!(error instanceof WorkflowVersionValidationException)) {
      throw error;
    }

    return error.issues.map(({ code, message, stepId }) => ({
      code,
      message,
      stepId,
    }));
  }
};
