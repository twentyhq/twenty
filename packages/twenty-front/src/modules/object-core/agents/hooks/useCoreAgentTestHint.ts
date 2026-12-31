import { useGetTriggerDescription } from '@/triggers/hooks/useGetTriggerDescription';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { getCoreAgentTestHint } from '@/object-core/agents/utils/getCoreAgentTestHint';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useTriggersOfTarget } from '@/triggers/hooks/useTriggersOfTarget';

export const useCoreAgentTestHint = (agent: Pick<CoreAgent, 'id'>) => {
  const { getTriggerDescription } = useGetTriggerDescription();
  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const { triggers } = useTriggersOfTarget({ agentId: agent.id });

  return getCoreAgentTestHint({
    triggers,
    getTriggerDetails: getTriggerDescription,
    getObjectLabelSingular: (objectMetadataId) =>
      objectMetadataItems.find(({ id }) => id === objectMetadataId)
        ?.labelSingular,
  });
};
