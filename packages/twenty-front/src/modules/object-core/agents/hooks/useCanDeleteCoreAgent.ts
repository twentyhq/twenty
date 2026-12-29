import { isDefined } from 'twenty-shared/utils';

import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCanDeleteCoreAgent = (
  agent: Partial<Pick<CoreAgent, 'applicationId'>> | undefined,
) => {
  const canDeleteAgents = useHasPermissionFlag(PermissionFlagType.AGENT_DELETE);
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  return canDeleteAgents && isDefined(agent) && getIsMetadataItemCustom(agent);
};
