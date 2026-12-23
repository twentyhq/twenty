import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useActivateWorkflowVersion } from '@/workflow/hooks/useActivateWorkflowVersion';
import { PUBLISH_WORKFLOW_AS_ME_DIALOG_ID } from '@/workflow/run-identity/constants/PublishWorkflowAsMeDialogId';
import { useRunCoreWorkflowsAsMe } from '@/workflow/run-identity/hooks/useRunCoreWorkflowsAsMe';
import { workflowPublishRefusalState } from '@/workflow/run-identity/states/workflowPublishRefusalState';

export const PublishWorkflowAsMeDialog = () => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const workflowPublishRefusal = useAtomStateValue(workflowPublishRefusalState);
  const { runCoreWorkflowsAsMe } = useRunCoreWorkflowsAsMe();
  const { activateWorkflowVersion } = useActivateWorkflowVersion();

  if (!isDefined(workflowPublishRefusal)) {
    return null;
  }

  const { coreWorkflowId, workflowVersionId, reason } = workflowPublishRefusal;

  const handlePublishAsMe = async () => {
    try {
      await runCoreWorkflowsAsMe([coreWorkflowId]);
      await activateWorkflowVersion({ coreWorkflowId, workflowVersionId });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  return (
    <ConfirmationDialog
      dialogId={PUBLISH_WORKFLOW_AS_ME_DIALOG_ID}
      title={t`Publish and run as you?`}
      subtitle={
        <>
          <p>{reason}</p>
          <p>{t`If you publish it as yourself, its automatic runs will use your access from now on. Steps that need access you don't have will fail.`}</p>
        </>
      }
      confirmButtonText={t`Publish and run as me`}
      confirmButtonColor="accent"
      onConfirmClick={handlePublishAsMe}
    />
  );
};
