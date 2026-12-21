import { isDefined, listExpressionFieldNodes } from 'twenty-shared/utils';
import {
  TRIGGER_STEP_ID,
  type WorkflowValidationIssue,
  type WorkflowValidationIssueCode,
} from 'twenty-shared/workflow';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { type WorkflowManualTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const buildIssue = (
  code: Extract<
    WorkflowValidationIssueCode,
    'FIELD_NOT_FOUND' | 'FIELD_REFERENCE_NOT_SUPPORTED'
  >,
  message: string,
): WorkflowValidationIssue => ({
  severity: 'error',
  code,
  message,
  stepId: TRIGGER_STEP_ID,
  path: 'settings.conditionalAvailability',
});

export const getManualTriggerRuleFieldIssues = ({
  trigger,
  flatFieldMetadataMaps,
  objectIdByNameSingular,
}: {
  trigger: WorkflowManualTrigger;
} & Pick<
  WorkflowValidationContext,
  'flatFieldMetadataMaps' | 'objectIdByNameSingular'
>): WorkflowValidationIssue[] => {
  const { availability, conditionalAvailability } = trigger.settings;

  if (
    !isDefined(conditionalAvailability) ||
    availability?.type !== 'SINGLE_RECORD'
  ) {
    return [];
  }

  const { objectNameSingular } = availability;
  const objectId = objectIdByNameSingular[objectNameSingular];

  return listExpressionFieldNodes(conditionalAvailability).flatMap(
    ({
      record,
      fieldUniversalIdentifier,
      relationFieldUniversalIdentifier,
    }) => {
      if (record !== 'currentRecord') {
        return [
          buildIssue(
            'FIELD_REFERENCE_NOT_SUPPORTED',
            `The visibility rule can only read fields of currentRecord, not of "${record}".`,
          ),
        ];
      }

      if (isDefined(relationFieldUniversalIdentifier)) {
        return [
          buildIssue(
            'FIELD_REFERENCE_NOT_SUPPORTED',
            'The visibility rule cannot read fields of related records.',
          ),
        ];
      }

      const field = findFlatEntityByUniversalIdentifier({
        flatEntityMaps: flatFieldMetadataMaps,
        universalIdentifier: fieldUniversalIdentifier,
      });

      if (
        !isDefined(objectId) ||
        !isDefined(field) ||
        field.objectMetadataId !== objectId
      ) {
        return [
          buildIssue(
            'FIELD_NOT_FOUND',
            `The visibility rule reads a field that is not a field of ${objectNameSingular}.`,
          ),
        ];
      }

      if (!field.isActive) {
        return [
          buildIssue(
            'FIELD_REFERENCE_NOT_SUPPORTED',
            `"${field.name}" is a deactivated field, which the visibility rule cannot read.`,
          ),
        ];
      }

      return [];
    },
  );
};
