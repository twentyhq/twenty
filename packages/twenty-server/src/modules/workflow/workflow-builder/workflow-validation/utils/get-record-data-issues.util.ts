import { richTextValueSchema } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import {
  getClosestCandidates,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { type WorkflowSettingRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-rule.type';
import { getWorkflowObjectFieldKeys } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-workflow-object-field-keys.util';
import { findRichTextFieldNames } from 'src/modules/workflow/workflow-executor/utils/find-rich-text-field-names.util';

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

  const { writableKeys } = getWorkflowObjectFieldKeys({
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
