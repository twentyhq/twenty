import { isNonEmptyString } from '@sniptt/guards';
import { getFilterValueValidationIssue, isDefined } from 'twenty-shared/utils';
import {
  CAPTURE_ALL_VARIABLE_TAG_INNER_REGEX,
  recordFilterSchema,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getEffectiveFilterFieldType } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-effective-filter-field-type.util';
import { getUnsupportedFilterOperand } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-unsupported-filter-operand.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { getRecordFilterFieldIssue } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-record-filter-field-issue.util';
import { type WorkflowFindRecordsAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const getFindRecordsFilterIssues = ({
  step,
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  step: Pick<WorkflowFindRecordsAction, 'id' | 'name' | 'settings'>;
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): WorkflowValidationIssue[] => {
  const stepLabel = step.name ?? step.id;

  return (step.settings.input.filter?.recordFilters ?? []).flatMap(
    (rawRecordFilter: unknown, index: number): WorkflowValidationIssue[] => {
      const parsedRecordFilter = recordFilterSchema.safeParse(rawRecordFilter);

      if (!parsedRecordFilter.success) {
        return [];
      }

      const recordFilter = parsedRecordFilter.data;
      const recordFilterPath = `settings.input.filter.recordFilters.${index}`;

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
