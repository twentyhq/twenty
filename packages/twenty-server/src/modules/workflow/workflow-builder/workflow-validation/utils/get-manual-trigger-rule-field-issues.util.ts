import { isDefined, listExpressionFieldNodes } from 'twenty-shared/utils';
import {
  TRIGGER_STEP_ID,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { type WorkflowManualTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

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

  const objectId = objectIdByNameSingular[availability.objectNameSingular];

  return listExpressionFieldNodes(conditionalAvailability)
    .filter(
      ({ fieldUniversalIdentifier, relationFieldUniversalIdentifier }) =>
        isDefined(relationFieldUniversalIdentifier) ||
        findFlatEntityByUniversalIdentifier({
          flatEntityMaps: flatFieldMetadataMaps,
          universalIdentifier: fieldUniversalIdentifier,
        })?.objectMetadataId !== objectId,
    )
    .map(({ fieldUniversalIdentifier }) => ({
      severity: 'error',
      code: 'FIELD_NOT_FOUND',
      message: `The visibility rule reads field "${fieldUniversalIdentifier}", which is not on ${availability.objectNameSingular}.`,
      stepId: TRIGGER_STEP_ID,
      path: 'settings.conditionalAvailability',
    }));
};
