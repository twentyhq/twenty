import { isDefined } from 'twenty-shared/utils';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

const isInputOptionsLogicFunctionOfProperty = ({
  property,
  universalIdentifier,
}: {
  property: InputSchemaProperty;
  universalIdentifier: string;
}): boolean =>
  property.optionsLogicFunctionUniversalIdentifier === universalIdentifier ||
  (isDefined(property.items) &&
    isInputOptionsLogicFunctionOfProperty({
      property: property.items,
      universalIdentifier,
    })) ||
  Object.values(property.properties ?? {}).some((nestedProperty) =>
    isInputOptionsLogicFunctionOfProperty({
      property: nestedProperty,
      universalIdentifier,
    }),
  );

export const isWorkflowActionInputOptionsLogicFunction = ({
  flatLogicFunction,
  workflowActionCandidates,
}: {
  flatLogicFunction: Pick<
    FlatLogicFunction,
    'applicationId' | 'universalIdentifier'
  >;
  workflowActionCandidates: Pick<
    FlatLogicFunction,
    'applicationId' | 'deletedAt' | 'workflowActionTriggerSettings'
  >[];
}): boolean =>
  workflowActionCandidates.some(
    (workflowActionCandidate) =>
      !isDefined(workflowActionCandidate.deletedAt) &&
      workflowActionCandidate.applicationId ===
        flatLogicFunction.applicationId &&
      (
        workflowActionCandidate.workflowActionTriggerSettings?.inputSchema ?? []
      ).some((property) =>
        isInputOptionsLogicFunctionOfProperty({
          property,
          universalIdentifier: flatLogicFunction.universalIdentifier,
        }),
      ),
  );
