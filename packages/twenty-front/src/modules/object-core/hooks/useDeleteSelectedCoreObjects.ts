import { type DocumentNode } from '@apollo/client';
import { useApolloClient } from '@apollo/client/react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { EMPTY_CORE_OBJECTS_SELECTION } from '@/object-core/constants/EmptyCoreObjectsSelection';
import { useSelectedCoreObjectIds } from '@/object-core/hooks/useSelectedCoreObjectIds';
import { type CoreObjectsSelectionStates } from '@/object-core/types/CoreObjectsSelectionStates';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { logError } from '~/utils/logError';

type UseDeleteSelectedCoreObjectsArgs = CoreObjectsSelectionStates & {
  deleteOne: (id: string) => Promise<unknown>;
  queryToRefetch: DocumentNode;
  getSeveralFailuresMessage: (counts: {
    failedCount: number;
    selectedCount: number;
  }) => string;
};

export const useDeleteSelectedCoreObjects = ({
  selectionState,
  filterSettingsState,
  deleteOne,
  queryToRefetch,
  getSeveralFailuresMessage,
}: UseDeleteSelectedCoreObjectsArgs) => {
  const apolloClient = useApolloClient();
  const { enqueueToast } = useToast();
  const setSelection = useSetAtomState(selectionState);
  const selectedIds = useSelectedCoreObjectIds({
    selectionState,
    filterSettingsState,
  });

  const deleteSelected = async () => {
    if (!isNonEmptyArray(selectedIds)) {
      return false;
    }

    const deletionErrors: unknown[] = [];

    for (const id of selectedIds) {
      try {
        await deleteOne(id);
      } catch (error) {
        deletionErrors.push(error);
      }
    }

    setSelection(EMPTY_CORE_OBJECTS_SELECTION);

    void apolloClient
      .refetchQueries({ include: [queryToRefetch] })
      .catch(logError);

    const [firstDeletionError] = deletionErrors;

    if (!isDefined(firstDeletionError)) {
      return true;
    }

    enqueueToast(
      getToastOptionsFromError({
        error: firstDeletionError,
        children:
          deletionErrors.length > 1
            ? getSeveralFailuresMessage({
                failedCount: deletionErrors.length,
                selectedCount: selectedIds.length,
              })
            : undefined,
      }),
    );

    return false;
  };

  return { deleteSelected, selectedIds };
};
