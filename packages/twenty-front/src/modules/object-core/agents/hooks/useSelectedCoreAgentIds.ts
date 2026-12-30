import { useIsCoreAgentsIndexPage } from '@/object-core/agents/hooks/useIsCoreAgentsIndexPage';
import { coreAgentsFilterSettingsState } from '@/object-core/agents/states/coreAgentsFilterSettingsState';
import { coreAgentsSelectionState } from '@/object-core/agents/states/coreAgentsSelectionState';
import { useSelectedCoreObjectIds } from '@/object-core/hooks/useSelectedCoreObjectIds';

export const useSelectedCoreAgentIds = () => {
  const isCoreAgentsIndexPage = useIsCoreAgentsIndexPage();
  const selectedCoreAgentIds = useSelectedCoreObjectIds({
    selectionState: coreAgentsSelectionState,
    filterSettingsState: coreAgentsFilterSettingsState,
  });

  return isCoreAgentsIndexPage ? selectedCoreAgentIds : [];
};
