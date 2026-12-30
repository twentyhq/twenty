import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useIsCoreAgentReadOnly = (
  agent: Partial<Pick<CoreAgent, 'applicationId'>>,
) => {
  const canUpdateAgents = useHasPermissionFlag(PermissionFlagType.AGENT_UPDATE);
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  return !canUpdateAgents || !getIsMetadataItemCustom(agent);
};
