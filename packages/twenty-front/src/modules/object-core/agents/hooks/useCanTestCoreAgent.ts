import { isDefined } from 'twenty-shared/utils';

import { useCoreAgentDirtyState } from '@/object-core/agents/hooks/useCoreAgentDirtyState';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';

export const useCanTestCoreAgent = (agent: CoreAgent | undefined) => {
  const { isDirty } = useCoreAgentDirtyState(agent);

  // a test runs the saved agent, so it waits for pending edits to be saved or discarded
  return (
    isDefined(agent) &&
    agent.callerPermissions.canRun &&
    agent.isActive &&
    !isDirty
  );
};
