import { useMutation } from '@apollo/client/react';
import { isDefined } from 'twenty-shared/utils';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { invalidateCoreWorkflowVersions } from '@/object-core/workflows/versions/utils/invalidateCoreWorkflowVersions';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { PUBLISH_WORKFLOW_AS_ME_DIALOG_ID } from '@/workflow/run-identity/constants/PublishWorkflowAsMeDialogId';
import { workflowPublishRefusalState } from '@/workflow/run-identity/states/workflowPublishRefusalState';
import { getRunIdentityNotHeldReason } from '@/workflow/run-identity/utils/getRunIdentityNotHeldReason';
import { ActivateCoreWorkflowVersionDocument } from '~/generated/graphql';

export const useActivateWorkflowVersion = () => {
  const apolloCoreClient = useApolloCoreClient();
  const [mutateCore] = useMutation(ActivateCoreWorkflowVersionDocument, {
    client: apolloCoreClient,
  });
  const setWorkflowPublishRefusal = useSetAtomState(
    workflowPublishRefusalState,
  );
  const { openDialog } = useDialog();

  const activateWorkflowVersion = async ({
    coreWorkflowId,
    workflowVersionId,
  }: {
    coreWorkflowId: string;
    workflowVersionId: string;
  }) => {
    try {
      await mutateCore({
        variables: { coreWorkflowVersionId: workflowVersionId },
      });
    } catch (error) {
      const reason = getRunIdentityNotHeldReason(error);

      if (!isDefined(reason)) {
        throw error;
      }

      setWorkflowPublishRefusal({ coreWorkflowId, workflowVersionId, reason });
      openDialog(PUBLISH_WORKFLOW_AS_ME_DIALOG_ID);

      return;
    }

    await invalidateCoreWorkflowVersions(apolloCoreClient);
  };

  return { activateWorkflowVersion };
};
