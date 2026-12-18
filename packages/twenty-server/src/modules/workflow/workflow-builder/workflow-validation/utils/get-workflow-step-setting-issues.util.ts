import { isPlainObject } from 'twenty-shared/utils';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { WORKFLOW_SETTING_RULES_BY_KIND } from 'src/modules/workflow/workflow-builder/workflow-validation/constants/workflow-setting-rules-by-kind.constant';
import { type WorkflowSettingDeclaration } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-declaration.type';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const getInputValue = (input: unknown, key: string): unknown =>
  isPlainObject(input) ? input[key] : undefined;

export const getWorkflowStepSettingIssues = ({
  step,
  declarations,
  context,
}: {
  step: Pick<WorkflowAction, 'id' | 'name'> & { settings: { input?: unknown } };
  declarations: WorkflowSettingDeclaration[];
  context: WorkflowValidationContext;
}): WorkflowValidationIssue[] =>
  declarations.flatMap((declaration) =>
    WORKFLOW_SETTING_RULES_BY_KIND[declaration.kind]({
      step,
      path: `settings.input.${declaration.inputKey}`,
      value: getInputValue(step.settings.input, declaration.inputKey),
      ...context,
    }),
  );
