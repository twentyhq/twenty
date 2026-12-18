import { isNonEmptyString } from '@sniptt/guards';
import { getFilterValueValidationIssue, isDefined } from 'twenty-shared/utils';
import {
  CAPTURE_ALL_VARIABLE_TAG_INNER_REGEX,
  recordFilterSchema,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { getEffectiveFilterFieldType } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-effective-filter-field-type.util';
import { getUnsupportedFilterOperand } from 'src/engine/metadata-modules/flat-field-metadata/utils/get-unsupported-filter-operand.util';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { getFindRecordsFilterFieldIssue } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-find-records-filter-field-issue.util';
import { type WorkflowFindRecordsAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const getFindRecordsFilterIssues = ({
  step,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  objectIdByNameSingular,
}: {
  step: Pick<WorkflowFindRecordsAction, 'id' | 'name' | 'settings'>;
} & Omit<
  WorkflowValidationContext,
  'application'
>): WorkflowValidationIssue[] => {
  const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: objectIdByNameSingular[step.settings.input.objectName],
    flatEntityMaps: flatObjectMetadataMaps,
  });

  if (!isDefined(flatObjectMetadata)) {
    return [];
  }

  return (step.settings.input.filter?.recordFilters ?? []).flatMap(
    (rawRecordFilter: unknown): WorkflowValidationIssue[] => {
      const parsedRecordFilter = recordFilterSchema.safeParse(rawRecordFilter);

      if (!parsedRecordFilter.success) {
        return [];
      }

      const recordFilter = parsedRecordFilter.data;
      const { value } = recordFilter;

      const fieldIssue = getFindRecordsFilterFieldIssue({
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
            code: 'INVALID_RECORD_FILTER_FIELD',
            message: `Step "${step.name ?? step.id}" has a filter that cannot run: ${fieldIssue}`,
            stepId: step.id,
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
            message: `Step "${step.name ?? step.id}" filters "${flatFieldMetadata.name}" with operand "${recordFilter.operand}", which field type "${unsupportedOperand.filterType}" does not support. Supported operands: ${unsupportedOperand.allowedOperands.join(', ')}.`,
            stepId: step.id,
          },
        ];
      }

      const fieldType = getEffectiveFilterFieldType({
        fieldType: flatFieldMetadata.type,
        relationTargetFieldType: relationTargetFlatFieldMetadata?.type,
      });

      // Variables are only resolved when the step runs
      if (
        !isNonEmptyString(value) ||
        isDefined(value.match(CAPTURE_ALL_VARIABLE_TAG_INNER_REGEX))
      ) {
        return [];
      }

      const issue = getFilterValueValidationIssue({
        fieldType,
        operand: recordFilter.operand,
        subFieldName: recordFilter.subFieldName,
        value,
      });

      if (!isDefined(issue)) {
        return [];
      }

      return [
        {
          severity: 'error',
          code: 'INVALID_RECORD_FILTER_VALUE',
          message:
            `Step "${step.name ?? step.id}" filters "${flatFieldMetadata.name}" with value "${issue.stringifiedValue}", which is not valid for operand "${issue.operand}" on field type "${issue.filterType}". ${issue.hint}`.trim(),
          stepId: step.id,
        },
      ];
    },
  );
};
