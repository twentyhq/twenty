import { isDefined } from 'twenty-shared/utils';

import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';

export const useIsCoreAgentReadOnly = (
  agent: Pick<CoreAgent, 'applicationId' | 'callerPermissions'> | undefined,
) => {
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  return (
    !isDefined(agent) ||
    !agent.callerPermissions.canUpdate ||
    !getIsMetadataItemCustom(agent)
  );
};
