import { richTextValueSchema } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import {
  getClosestCandidates,
  isStandaloneVariableString,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { isRelationNestedOperation } from 'src/engine/api/common/common-args-processors/data-arg-processor/utils/is-relation-nested-operation.util';
import { type WorkflowSettingRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-rule.type';
import { getWorkflowObjectFieldKeys } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-workflow-object-field-keys.util';
import { findRichTextFieldNames } from 'src/modules/workflow/workflow-executor/utils/find-rich-text-field-names.util';
import { formatWorkflowRecordRelationFields } from 'src/modules/workflow/workflow-executor/utils/format-workflow-record-relation-fields.util';

export const getRecordDataIssues: WorkflowSettingRule = ({
  step,
  path,
  value,
  flatObjectMetadata,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}) => {
  if (!isPlainObject(value) || !isDefined(flatObjectMetadata)) {
    return [];
  }

  const { writableKeys, joinColumnNameByRelationName } =
    getWorkflowObjectFieldKeys({
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });
  const { formattedRecord } = formatWorkflowRecordRelationFields(value, {
    flatObjectMetadata,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  });
  const richTextFieldNames = new Set(
    findRichTextFieldNames({ flatObjectMetadata, flatFieldMetadataMaps }),
  );
  const stepLabel = step.name ?? step.id;

  return Object.entries(value).flatMap(
    ([key, keyValue]): WorkflowValidationIssue[] => {
      const keyPath = `${path}.${key}`;

      if (!writableKeys.has(key)) {
        return [
          {
            severity: 'warning',
            code: 'RECORD_KEY_NOT_FOUND',
            message: `Step "${stepLabel}" sets "${key}", which is not a field of ${flatObjectMetadata.nameSingular}, so the run ignores it.`,
            stepId: step.id,
            path: keyPath,
            hint: `Use a field name of ${flatObjectMetadata.nameSingular}, or the join column of a relation (such as companyId).`,
            suggestions: getClosestCandidates(key, [...writableKeys]),
          },
        ];
      }

      const joinColumnName = joinColumnNameByRelationName.get(key);

      if (
        isDefined(joinColumnName) &&
        key in formattedRecord &&
        !isRelationNestedOperation(keyValue) &&
        !isStandaloneVariableString(keyValue)
      ) {
        return [
          {
            severity: 'error',
            code: 'INVALID_SETTING_VALUE',
            message: `Step "${stepLabel}" sets the relation "${key}" to a value that is not a link to a record, so the run fails.`,
            stepId: step.id,
            path: keyPath,
            hint: `Replace "${key}" with "${joinColumnName}" set to the id of the related record.`,
          },
        ];
      }

      if (
        !richTextFieldNames.has(key) ||
        !isDefined(keyValue) ||
        richTextValueSchema.strict().safeParse(keyValue).success
      ) {
        return [];
      }

      return [
        {
          severity: 'error',
          code: 'INVALID_RICH_TEXT_FIELD',
          message: `Rich text field "${key}" in step "${stepLabel}" must be a rich text object (e.g. { "markdown": "..." }), not a plain value.`,
          stepId: step.id,
          path: keyPath,
          hint: `Set ${keyPath} to { "markdown": "..." }.`,
        },
      ];
    },
  );
};
