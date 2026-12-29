import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import {
  getClosestCandidates,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { type WorkflowSettingRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-rule.type';
import { getWorkflowObjectFieldKeys } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-workflow-object-field-keys.util';

export const getFieldReferenceIssues: WorkflowSettingRule = ({
  step,
  path,
  value,
  flatObjectMetadata,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}) => {
  if (!Array.isArray(value) || !isDefined(flatObjectMetadata)) {
    return [];
  }

  const { writableKeys, joinColumnNameByRelationName } =
    getWorkflowObjectFieldKeys({
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    });
  const stepLabel = step.name ?? step.id;

  return value.flatMap(
    (fieldName: unknown, index): WorkflowValidationIssue[] => {
      if (!isString(fieldName)) {
        return [];
      }

      const fieldPath = `${path}.${index}`;
      const joinColumnName = joinColumnNameByRelationName.get(fieldName);

      if (isDefined(joinColumnName)) {
        return [
          {
            severity: 'warning',
            code: 'RECORD_KEY_NOT_FOUND',
            message: `Step "${stepLabel}" lists the relation "${fieldName}", which the run ignores: a relation to a single record is updated through its join column.`,
            stepId: step.id,
            path: fieldPath,
            hint: `Replace "${fieldName}" with "${joinColumnName}", and set "${joinColumnName}" to the related record id in objectRecord.`,
            suggestions: [joinColumnName],
          },
        ];
      }

      if (writableKeys.has(fieldName)) {
        return [];
      }

      return [
        {
          severity: 'warning',
          code: 'RECORD_KEY_NOT_FOUND',
          message: `Step "${stepLabel}" lists "${fieldName}", which is not a field of ${flatObjectMetadata.nameSingular}, so the run ignores it.`,
          stepId: step.id,
          path: fieldPath,
          hint: `Use a field name of ${flatObjectMetadata.nameSingular}, or the join column of a relation (such as companyId).`,
          suggestions: getClosestCandidates(
            fieldName,
            [...writableKeys].filter(
              (key) => !joinColumnNameByRelationName.has(key),
            ),
          ),
        },
      ];
    },
  );
};
