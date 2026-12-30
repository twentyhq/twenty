import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';

import { coreAgentsFilterSettingsState } from '@/object-core/agents/states/coreAgentsFilterSettingsState';
import { coreAgentsSelectionState } from '@/object-core/agents/states/coreAgentsSelectionState';
import { useDeleteSelectedCoreObjects } from '@/object-core/hooks/useDeleteSelectedCoreObjects';
import {
  DeleteOneAgentDocument,
  FindManyAgentsDocument,
} from '~/generated-metadata/graphql';

export const useDeleteSelectedCoreAgents = () => {
  const { t } = useLingui();
  const [deleteOneAgent] = useMutation(DeleteOneAgentDocument);

  const { deleteSelected, selectedIds } = useDeleteSelectedCoreObjects({
    selectionState: coreAgentsSelectionState,
    filterSettingsState: coreAgentsFilterSettingsState,
    deleteOne: (id) => deleteOneAgent({ variables: { input: { id } } }),
    queryToRefetch: FindManyAgentsDocument,
    getSeveralFailuresMessage: ({ failedCount, selectedCount }) =>
      t`Failed to delete ${failedCount} of ${selectedCount} agents`,
  });

  return {
    deleteSelectedCoreAgents: deleteSelected,
    selectedCoreAgentIds: selectedIds,
  };
};
