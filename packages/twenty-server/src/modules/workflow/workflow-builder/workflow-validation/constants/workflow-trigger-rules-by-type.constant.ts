import { type WorkflowTriggerRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-trigger-rule.type';
import { getAppEventTriggerAccountIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-app-event-trigger-account-issues.util';
import { getCronTriggerScheduleIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-cron-trigger-schedule-issues.util';
import { getManualTriggerRuleFieldIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-manual-trigger-rule-field-issues.util';
import { getTriggerObjectIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-trigger-object-issues.util';
import {
  type WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

type WorkflowTriggerRulesByType = {
  [TType in WorkflowTriggerType]: WorkflowTriggerRule<
    Extract<WorkflowTrigger, { type: TType }>
  >[];
};

export const WORKFLOW_TRIGGER_RULES_BY_TYPE: WorkflowTriggerRulesByType = {
  [WorkflowTriggerType.APP_EVENT]: [getAppEventTriggerAccountIssues],
  [WorkflowTriggerType.CRON]: [getCronTriggerScheduleIssues],
  [WorkflowTriggerType.DATABASE_EVENT]: [getTriggerObjectIssues],
  [WorkflowTriggerType.MANUAL]: [
    getTriggerObjectIssues,
    getManualTriggerRuleFieldIssues,
  ],
  [WorkflowTriggerType.WEBHOOK]: [],
};
