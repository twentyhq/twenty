import { isDefined } from 'twenty-shared/utils';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

import { type FlatLogicFunctionMaps } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function-maps.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

const isOptionsLogicFunctionOfProperty = (
  property: InputSchemaProperty,
  universalIdentifier: string,
): boolean =>
  property.optionsLogicFunctionUniversalIdentifier === universalIdentifier ||
  (isDefined(property.items) &&
    isOptionsLogicFunctionOfProperty(property.items, universalIdentifier)) ||
  Object.values(property.properties ?? {}).some((nestedProperty) =>
    isOptionsLogicFunctionOfProperty(nestedProperty, universalIdentifier),
  );

// Only a workflow action of the same application can expose a function as its options source
export const isWorkflowActionOptionsLogicFunction = ({
  flatLogicFunction,
  flatLogicFunctionMaps,
}: {
  flatLogicFunction: Pick<
    FlatLogicFunction,
    'applicationId' | 'universalIdentifier'
  >;
  flatLogicFunctionMaps: Pick<FlatLogicFunctionMaps, 'byUniversalIdentifier'>;
}): boolean =>
  Object.values(flatLogicFunctionMaps.byUniversalIdentifier)
    .filter(isDefined)
    .some(
      (workflowActionCandidate) =>
        !isDefined(workflowActionCandidate.deletedAt) &&
        workflowActionCandidate.applicationId ===
          flatLogicFunction.applicationId &&
        (
          workflowActionCandidate.workflowActionTriggerSettings?.inputSchema ??
          []
        ).some((property) =>
          isOptionsLogicFunctionOfProperty(
            property,
            flatLogicFunction.universalIdentifier,
          ),
        ),
    );
