import { useMutation } from '@apollo/client/react';
import { t } from '@lingui/core/macro';
import { useCallback, useState } from 'react';

import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { CREATE_CORE_WORKFLOW } from '@/object-core/workflows/graphql/mutations/createCoreWorkflow';
import { invalidateCoreWorkflowQueries } from '@/object-core/workflows/utils/invalidateCoreWorkflowQueries';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { useToast } from 'twenty-ui/components/feedback';
import {
  type CreateCoreWorkflowMutation,
  type CreateCoreWorkflowMutationVariables,
} from '~/generated/graphql';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { logError } from '~/utils/logError';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const useCreateCoreWorkflow = () => {
  const apolloCoreClient = useApolloCoreClient();

  const canCreateCoreWorkflow = useHasPermissionFlag(
    PermissionFlagType.WORKFLOW_CREATE_PRIVATE,
  );
  const canCreatePublicCoreWorkflow = useHasPermissionFlag(
    PermissionFlagType.WORKFLOW_CREATE,
  );

  const [createCoreWorkflowMutation] = useMutation<
    CreateCoreWorkflowMutation,
    CreateCoreWorkflowMutationVariables
  >(CREATE_CORE_WORKFLOW, { client: apolloCoreClient });

  const [isCreatingCoreWorkflow, setIsCreatingCoreWorkflow] = useState(false);

  const navigate = useNavigateApp();

  const setNewRecordTitleCellToOpen = useSetAtomState(
    newRecordTitleCellToOpenState,
  );

  const { enqueueToast } = useToast();

  const createCoreWorkflow = useCallback(async () => {
    if (isCreatingCoreWorkflow || !canCreateCoreWorkflow) {
      return;
    }

    setIsCreatingCoreWorkflow(true);

    let coreWorkflowId: string | null | undefined;

    try {
      const { data } = await createCoreWorkflowMutation({
        variables: { input: { isPrivate: !canCreatePublicCoreWorkflow } },
      });

      coreWorkflowId = data?.createCoreWorkflow.id;
    } catch (error) {
      logError(error);
      enqueueToast({
        status: 'error',
        children: t`Failed to create workflow`,
      });

      return;
    } finally {
      setIsCreatingCoreWorkflow(false);
    }

    if (!isDefined(coreWorkflowId)) {
      enqueueToast({
        status: 'error',
        children: t`Failed to create workflow`,
      });

      return;
    }

    setNewRecordTitleCellToOpen({
      recordId: coreWorkflowId,
      fieldName: 'name',
    });
    navigate(AppPath.WorkflowCoreShowPage, { coreWorkflowId });
    await invalidateCoreWorkflowQueries(apolloCoreClient);
  }, [
    canCreateCoreWorkflow,
    canCreatePublicCoreWorkflow,
    apolloCoreClient,
    createCoreWorkflowMutation,
    navigate,
    setNewRecordTitleCellToOpen,
    enqueueToast,
    isCreatingCoreWorkflow,
  ]);

  return { createCoreWorkflow, canCreateCoreWorkflow, isCreatingCoreWorkflow };
};
