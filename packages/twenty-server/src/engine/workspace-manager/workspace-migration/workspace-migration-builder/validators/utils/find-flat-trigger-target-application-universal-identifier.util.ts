import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

type FlatTriggerTargetMaps = {
  byUniversalIdentifier: Partial<
    Record<string, Pick<UniversalFlatTrigger, 'applicationUniversalIdentifier'>>
  >;
};

export const findFlatTriggerTargetApplicationUniversalIdentifier = ({
  flatTrigger: {
    logicFunctionUniversalIdentifier,
    agentUniversalIdentifier,
    workflowUniversalIdentifier,
  },
  maps: { flatLogicFunctionMaps, flatAgentMaps, flatWorkflowMaps },
}: {
  flatTrigger: Pick<
    UniversalFlatTrigger,
    | 'logicFunctionUniversalIdentifier'
    | 'agentUniversalIdentifier'
    | 'workflowUniversalIdentifier'
  >;
  maps: {
    flatLogicFunctionMaps: FlatTriggerTargetMaps;
    flatAgentMaps: FlatTriggerTargetMaps;
    flatWorkflowMaps: FlatTriggerTargetMaps;
  };
}): string | undefined => {
  if (isDefined(logicFunctionUniversalIdentifier)) {
    return flatLogicFunctionMaps.byUniversalIdentifier[
      logicFunctionUniversalIdentifier
    ]?.applicationUniversalIdentifier;
  }

  if (isDefined(agentUniversalIdentifier)) {
    return flatAgentMaps.byUniversalIdentifier[agentUniversalIdentifier]
      ?.applicationUniversalIdentifier;
  }

  if (isDefined(workflowUniversalIdentifier)) {
    return flatWorkflowMaps.byUniversalIdentifier[workflowUniversalIdentifier]
      ?.applicationUniversalIdentifier;
  }

  return undefined;
};
