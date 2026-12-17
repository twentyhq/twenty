import { WorkflowActionType } from 'twenty-shared/workflow';

import { type WorkflowStepRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-step-rule.type';
import { getCodeStepCompilationIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-code-step-compilation-issues.util';
import { getEmailStepBodyIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-email-step-body-issues.util';
import { getFindRecordsFilterValueIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-find-records-filter-value-issues.util';
import { getFormStepIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-form-step-issues.util';
import { getPickRecordLoadBalanceIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-pick-record-load-balance-issues.util';
import { getRecordStepRichTextIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-record-step-rich-text-issues.util';
import { getRecordStepTargetObjectIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-record-step-target-object-issues.util';
import { getUpdateRecordFieldsToUpdateIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-update-record-fields-to-update-issues.util';
import { getWaitForEventNameIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-wait-for-event-name-issues.util';
import { validateWorkflowAiAgentStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-ai-agent-step.util';
import { validateWorkflowClassifyStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-classify-step.util';
import { validateWorkflowConversationStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-conversation-step.util';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

type WorkflowStepRulesByType = {
  [TType in WorkflowActionType]: WorkflowStepRule<
    Extract<WorkflowAction, { type: TType }>
  >[];
};

export const WORKFLOW_STEP_RULES_BY_TYPE: WorkflowStepRulesByType = {
  [WorkflowActionType.AI_AGENT]: [
    validateWorkflowAiAgentStep,
    validateWorkflowConversationStep,
  ],
  [WorkflowActionType.CLASSIFY]: [validateWorkflowClassifyStep],
  [WorkflowActionType.CODE]: [getCodeStepCompilationIssues],
  [WorkflowActionType.CREATE_CALENDAR_EVENT]: [],
  [WorkflowActionType.CREATE_RECORD]: [
    getRecordStepTargetObjectIssues,
    getRecordStepRichTextIssues,
  ],
  [WorkflowActionType.DELAY]: [],
  [WorkflowActionType.DELETE_RECORD]: [getRecordStepTargetObjectIssues],
  [WorkflowActionType.DRAFT_EMAIL]: [getEmailStepBodyIssues],
  [WorkflowActionType.EMPTY]: [],
  [WorkflowActionType.FILTER]: [],
  [WorkflowActionType.FIND_RECORDS]: [
    getRecordStepTargetObjectIssues,
    getFindRecordsFilterValueIssues,
  ],
  [WorkflowActionType.FORM]: [getFormStepIssues],
  [WorkflowActionType.HTTP_REQUEST]: [],
  [WorkflowActionType.IF_ELSE]: [],
  [WorkflowActionType.ITERATOR]: [],
  [WorkflowActionType.LOGIC_FUNCTION]: [],
  [WorkflowActionType.MCP_TOOL]: [],
  [WorkflowActionType.PICK_RECORD]: [
    getRecordStepTargetObjectIssues,
    getPickRecordLoadBalanceIssues,
  ],
  [WorkflowActionType.SEND_CHAT_MESSAGE]: [validateWorkflowConversationStep],
  [WorkflowActionType.SEND_EMAIL]: [getEmailStepBodyIssues],
  [WorkflowActionType.UPDATE_RECORD]: [
    getRecordStepTargetObjectIssues,
    getRecordStepRichTextIssues,
    getUpdateRecordFieldsToUpdateIssues,
  ],
  [WorkflowActionType.UPSERT_RECORD]: [
    getRecordStepTargetObjectIssues,
    getRecordStepRichTextIssues,
  ],
  [WorkflowActionType.WAIT_FOR_EVENT]: [getWaitForEventNameIssues],
};
