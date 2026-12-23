import { type WorkflowSettingKind } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-declaration.type';
import { type WorkflowSettingRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-rule.type';
import { getFieldReferenceIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-field-reference-issues.util';
import { getObjectReferenceIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-object-reference-issues.util';
import { getRecordDataIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-record-data-issues.util';
import { getRecordFilterIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-record-filter-issues.util';

export const WORKFLOW_SETTING_RULES_BY_KIND: Record<
  WorkflowSettingKind,
  WorkflowSettingRule
> = {
  OBJECT_REFERENCE: getObjectReferenceIssues,
  RECORD_DATA: getRecordDataIssues,
  FIELD_REFERENCE: getFieldReferenceIssues,
  RECORD_FILTER: getRecordFilterIssues,
};
