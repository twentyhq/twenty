import { isNonEmptyString } from '@sniptt/guards';
import {
  getFilterValueValidationIssue,
  isDefined,
  isPlainObject,
} from 'twenty-shared/utils';
import {
  CAPTURE_ALL_VARIABLE_TAG_INNER_REGEX,
  recordFilterSchema,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { getEffectiveFilterFieldType } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-effective-filter-field-type.util';
import { getUnsupportedFilterOperand } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-unsupported-filter-operand.util';
import { type WorkflowSettingRule } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-setting-rule.type';
import { getRecordFilterFieldIssue } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-record-filter-field-issue.util';

export const getRecordFilterIssues: WorkflowSettingRule = ({
  step,
  path,
  value,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}) => {
  if (
    !isDefined(flatObjectMetadata) ||
    !isPlainObject(value) ||
    !Array.isArray(value.recordFilters)
  ) {
    return [];
  }

  const stepLabel = step.name ?? step.id;

  return value.recordFilters.flatMap(
    (rawRecordFilter: unknown, index): WorkflowValidationIssue[] => {
      const parsedRecordFilter = recordFilterSchema.safeParse(rawRecordFilter);

      if (!parsedRecordFilter.success) {
        return [];
      }

      const recordFilter = parsedRecordFilter.data;
      const recordFilterPath = `${path}.recordFilters.${index}`;

      const fieldIssue = getRecordFilterFieldIssue({
        fieldMetadataId: recordFilter.fieldMetadataId,
        relationTargetFieldMetadataId:
          recordFilter.relationTargetFieldMetadataId,
        flatObjectMetadata,
        flatFieldMetadataMaps,
      });

      if (isDefined(fieldIssue)) {
        return [
          {
            severity: 'error',
            code: fieldIssue.code,
            message: `Step "${stepLabel}" has a filter that cannot run: ${fieldIssue.message}`,
            stepId: step.id,
            path: `${recordFilterPath}.${fieldIssue.settingKey}`,
            suggestions: fieldIssue.suggestions,
          },
        ];
      }

      const flatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: recordFilter.fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      });

      if (!isDefined(flatFieldMetadata)) {
        return [];
      }

      const relationTargetFlatFieldMetadata = isDefined(
        recordFilter.relationTargetFieldMetadataId,
      )
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: recordFilter.relationTargetFieldMetadataId,
            flatEntityMaps: flatFieldMetadataMaps,
          })
        : undefined;

      const unsupportedOperand = getUnsupportedFilterOperand({
        operand: recordFilter.operand,
        fieldType: flatFieldMetadata.type,
        subFieldName: recordFilter.subFieldName,
        relationTargetFieldType: relationTargetFlatFieldMetadata?.type,
      });

      if (isDefined(unsupportedOperand)) {
        return [
          {
            severity: 'error',
            code: 'RECORD_FILTER_OPERAND_NOT_SUPPORTED',
            message: `Step "${stepLabel}" filters "${flatFieldMetadata.name}" with operand "${recordFilter.operand}", which field type "${unsupportedOperand.filterType}" does not support. Supported operands: ${unsupportedOperand.allowedOperands.join(', ')}.`,
            stepId: step.id,
            path: `${recordFilterPath}.operand`,
            suggestions: [...unsupportedOperand.allowedOperands],
          },
        ];
      }

      const { value: filterValue } = recordFilter;

      if (
        !isNonEmptyString(filterValue) ||
        isDefined(filterValue.match(CAPTURE_ALL_VARIABLE_TAG_INNER_REGEX))
      ) {
        return [];
      }

      const valueIssue = getFilterValueValidationIssue({
        fieldType: getEffectiveFilterFieldType({
          fieldType: flatFieldMetadata.type,
          relationTargetFieldType: relationTargetFlatFieldMetadata?.type,
        }),
        operand: recordFilter.operand,
        subFieldName: recordFilter.subFieldName,
        value: filterValue,
      });

      if (!isDefined(valueIssue)) {
        return [];
      }

      return [
        {
          severity: 'error',
          code: 'INVALID_RECORD_FILTER_VALUE',
          message:
            `Step "${stepLabel}" filters "${flatFieldMetadata.name}" with value "${valueIssue.stringifiedValue}", which is not valid for operand "${valueIssue.operand}" on field type "${valueIssue.filterType}". ${valueIssue.hint}`.trim(),
          stepId: step.id,
          path: `${recordFilterPath}.value`,
        },
      ];
    },
  );
};
