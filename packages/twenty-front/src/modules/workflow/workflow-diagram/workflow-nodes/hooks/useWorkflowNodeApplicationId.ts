import { useQuery } from '@apollo/client/react';

import { logicFunctionsSelector } from '@/logic-functions/states/logicFunctionsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type WorkflowDiagramStepNodeData } from '@/workflow/workflow-diagram/types/WorkflowDiagram';
import { isDefined } from 'twenty-shared/utils';
import { FindManyEventMetadataDocument } from '~/generated-metadata/graphql';

export const useWorkflowNodeApplicationId = (
  data: WorkflowDiagramStepNodeData,
): string | null | undefined => {
  const logicFunctions = useAtomStateValue(logicFunctionsSelector);

  const logicFunctionId =
    data.nodeType === 'action' ? data.logicFunctionId : undefined;

  const eventUniversalIdentifier =
    data.nodeType === 'trigger' ? data.eventUniversalIdentifier : undefined;

  const { data: eventMetadataData } = useQuery(FindManyEventMetadataDocument, {
    skip: !isDefined(eventUniversalIdentifier),
  });

  if (isDefined(logicFunctionId)) {
    return logicFunctions.find(
      (logicFunction) => logicFunction.id === logicFunctionId,
    )?.applicationId;
  }

  if (isDefined(eventUniversalIdentifier)) {
    return eventMetadataData?.findManyEventMetadata.find(
      (appEvent) => appEvent.universalIdentifier === eventUniversalIdentifier,
    )?.applicationId;
  }

  return undefined;
};
