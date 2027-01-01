import { WorkflowActionType } from 'twenty-shared/workflow';

import { type WorkflowSettingDeclaration } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-declaration.type';
import { type WorkflowStepRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-step-rule.type';
import { getCodeStepCompilationIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-code-step-compilation-issues.util';
import { getEmailStepBodyIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-email-step-body-issues.util';
import { getFormStepIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-form-step-issues.util';
import { getPickRecordLoadBalanceIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-pick-record-load-balance-issues.util';
import { getWaitForEventNameIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-wait-for-event-name-issues.util';
import { validateWorkflowAiAgentStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-ai-agent-step.util';
import { validateWorkflowClassifyStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-classify-step.util';
import { validateWorkflowConversationStep } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/validate-workflow-conversation-step.util';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

type WorkflowStepValidationByType = {
  [TType in WorkflowAction['type']]: {
    settings: WorkflowSettingDeclaration<
      Extract<WorkflowAction, { type: TType }>
    >[];
    rules: WorkflowStepRule<Extract<WorkflowAction, { type: TType }>>[];
  };
};

const NO_VALIDATION = { settings: [], rules: [] };

export const WORKFLOW_STEP_VALIDATION_BY_TYPE: WorkflowStepValidationByType = {
  [WorkflowActionType.AI_AGENT]: {
    settings: [],
    rules: [validateWorkflowAiAgentStep, validateWorkflowConversationStep],
  },
  [WorkflowActionType.CLASSIFY]: {
    settings: [],
    rules: [validateWorkflowClassifyStep],
  },
  [WorkflowActionType.CODE]: {
    settings: [],
    rules: [getCodeStepCompilationIssues],
  },
  [WorkflowActionType.CREATE_CALENDAR_EVENT]: NO_VALIDATION,
  [WorkflowActionType.CREATE_RECORD]: {
    settings: [
      { kind: 'OBJECT_REFERENCE', inputKey: 'objectName' },
      {
        kind: 'RECORD_DATA',
        inputKey: 'objectRecord',
        objectInputKey: 'objectName',
      },
    ],
    rules: [],
  },
  [WorkflowActionType.DELAY]: NO_VALIDATION,
  [WorkflowActionType.DELETE_RECORD]: {
    settings: [{ kind: 'OBJECT_REFERENCE', inputKey: 'objectName' }],
    rules: [],
  },
  [WorkflowActionType.DRAFT_EMAIL]: {
    settings: [],
    rules: [getEmailStepBodyIssues],
  },
  [WorkflowActionType.EMPTY]: NO_VALIDATION,
  [WorkflowActionType.FILTER]: NO_VALIDATION,
  [WorkflowActionType.FIND_RECORDS]: {
    settings: [
      { kind: 'OBJECT_REFERENCE', inputKey: 'objectName' },
      {
        kind: 'RECORD_FILTER',
        inputKey: 'filter',
        objectInputKey: 'objectName',
      },
    ],
    rules: [],
  },
  [WorkflowActionType.FORM]: {
    settings: [],
    rules: [getFormStepIssues],
  },
  [WorkflowActionType.HTTP_REQUEST]: NO_VALIDATION,
  [WorkflowActionType.IF_ELSE]: NO_VALIDATION,
  [WorkflowActionType.ITERATOR]: NO_VALIDATION,
  [WorkflowActionType.LOGIC_FUNCTION]: NO_VALIDATION,
  [WorkflowActionType.MCP_TOOL]: NO_VALIDATION,
  [WorkflowActionType.PICK_RECORD]: {
    settings: [{ kind: 'OBJECT_REFERENCE', inputKey: 'objectName' }],
    rules: [getPickRecordLoadBalanceIssues],
  },
  [WorkflowActionType.SEND_CHAT_MESSAGE]: {
    settings: [],
    rules: [validateWorkflowConversationStep],
  },
  [WorkflowActionType.SEND_EMAIL]: {
    settings: [],
    rules: [getEmailStepBodyIssues],
  },
  [WorkflowActionType.UPDATE_RECORD]: {
    settings: [
      { kind: 'OBJECT_REFERENCE', inputKey: 'objectName' },
      {
        kind: 'RECORD_DATA',
        inputKey: 'objectRecord',
        objectInputKey: 'objectName',
      },
      {
        kind: 'FIELD_REFERENCE',
        inputKey: 'fieldsToUpdate',
        objectInputKey: 'objectName',
        isRequired: true,
      },
    ],
    rules: [],
  },
  [WorkflowActionType.UPSERT_RECORD]: {
    settings: [
      { kind: 'OBJECT_REFERENCE', inputKey: 'objectName' },
      {
        kind: 'RECORD_DATA',
        inputKey: 'objectRecord',
        objectInputKey: 'objectName',
      },
    ],
    rules: [],
  },
  [WorkflowActionType.WAIT_FOR_EVENT]: {
    settings: [],
    rules: [getWaitForEventNameIssues],
  },
};
