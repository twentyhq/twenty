import { useMutation } from '@apollo/client/react';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { EMPTY_CORE_OBJECTS_SELECTION } from '@/object-core/constants/EmptyCoreObjectsSelection';
import { useSelectedCoreObjectIds } from '@/object-core/hooks/useSelectedCoreObjectIds';
import { DELETE_CORE_WORKFLOWS } from '@/object-core/workflows/graphql/mutations/deleteCoreWorkflows';
import { coreWorkflowsFilterSettingsState } from '@/object-core/workflows/states/coreWorkflowsFilterSettingsState';
import { coreWorkflowsSelectionState } from '@/object-core/workflows/states/coreWorkflowsSelectionState';
import { invalidateCoreWorkflowQueries } from '@/object-core/workflows/utils/invalidateCoreWorkflowQueries';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { useToast } from 'twenty-ui/components/feedback';
import {
  type DeleteCoreWorkflowsMutation,
  type DeleteCoreWorkflowsMutationVariables,
} from '~/generated/graphql';
import { logError } from '~/utils/logError';
import { useLingui } from '@lingui/react/macro';

export const useDeleteSelectedCoreWorkflows = () => {
  const { t } = useLingui();
  const apolloCoreClient = useApolloCoreClient();

  const setCoreWorkflowsSelection = useSetAtomState(
    coreWorkflowsSelectionState,
  );

  const { enqueueToast } = useToast();

  const [deleteCoreWorkflowsMutation] = useMutation<
    DeleteCoreWorkflowsMutation,
    DeleteCoreWorkflowsMutationVariables
  >(DELETE_CORE_WORKFLOWS, { client: apolloCoreClient });

  const selectedCoreWorkflowIds = useSelectedCoreObjectIds({
    selectionState: coreWorkflowsSelectionState,
    filterSettingsState: coreWorkflowsFilterSettingsState,
  });

  const deleteSelectedCoreWorkflows = async (
    coreWorkflowIds = selectedCoreWorkflowIds,
  ) => {
    if (!isNonEmptyArray(coreWorkflowIds)) {
      return false;
    }

    let deletedCoreWorkflows: NonNullable<
      DeleteCoreWorkflowsMutation['deleteCoreWorkflows']
    >;

    try {
      const { data } = await deleteCoreWorkflowsMutation({
        variables: { input: { coreWorkflowIds } },
      });

      deletedCoreWorkflows = data?.deleteCoreWorkflows ?? [];
    } catch (error) {
      logError(error);
      enqueueToast({
        status: 'error',
        children: t`Failed to delete workflows`,
      });

      return false;
    }

    if (!isNonEmptyArray(deletedCoreWorkflows)) {
      enqueueToast({
        status: 'error',
        children: t`No workflows were deleted`,
      });

      return false;
    }

    setCoreWorkflowsSelection(EMPTY_CORE_OBJECTS_SELECTION);

    void invalidateCoreWorkflowQueries(apolloCoreClient).catch(logError);

    return true;
  };

  return { deleteSelectedCoreWorkflows, selectedCoreWorkflowIds };
};
