import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';

import { coreLogicFunctionsFilterSettingsState } from '@/object-core/logic-functions/states/coreLogicFunctionsFilterSettingsState';
import { coreLogicFunctionsSelectionState } from '@/object-core/logic-functions/states/coreLogicFunctionsSelectionState';
import { useDeleteSelectedCoreObjects } from '@/object-core/hooks/useDeleteSelectedCoreObjects';
import {
  DeleteOneLogicFunctionDocument,
  FindManyLogicFunctionsDocument,
} from '~/generated-metadata/graphql';

export const useDeleteSelectedCoreLogicFunctions = () => {
  const { t } = useLingui();
  const [deleteOneLogicFunction] = useMutation(DeleteOneLogicFunctionDocument);

  const { deleteSelected, selectedIds } = useDeleteSelectedCoreObjects({
    selectionState: coreLogicFunctionsSelectionState,
    filterSettingsState: coreLogicFunctionsFilterSettingsState,
    deleteOne: (id) => deleteOneLogicFunction({ variables: { input: { id } } }),
    queryToRefetch: FindManyLogicFunctionsDocument,
    getSeveralFailuresMessage: ({ failedCount, selectedCount }) =>
      t`Failed to delete ${failedCount} of ${selectedCount} functions`,
  });

  return {
    deleteSelectedCoreLogicFunctions: deleteSelected,
    selectedCoreLogicFunctionIds: selectedIds,
  };
};
