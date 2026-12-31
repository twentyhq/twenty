import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { AppPath } from 'twenty-shared/types';
import { useToast } from 'twenty-ui/components/feedback';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { CORE_WEBHOOK_DELETE_DIALOG_ID } from '@/object-core/webhooks/constants/CoreWebhookDeleteDialogId';
import { getDeleteCoreWebhooksConfirmationContent } from '@/object-core/webhooks/utils/getDeleteCoreWebhooksConfirmationContent';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { DeleteWebhookDocument } from '~/generated-metadata/graphql';
import { useNavigateApp } from '~/hooks/useNavigateApp';

type CoreWebhookDeleteConfirmationDialogProps = {
  webhookId: string;
};

export const CoreWebhookDeleteConfirmationDialog = ({
  webhookId,
}: CoreWebhookDeleteConfirmationDialogProps) => {
  const { t } = useLingui();
  const navigate = useNavigateApp();
  const { enqueueToast } = useToast();
  const [deleteWebhook] = useMutation(DeleteWebhookDocument);

  const handleDelete = async () => {
    try {
      await deleteWebhook({ variables: { id: webhookId } });
      enqueueToast({
        status: 'success',
        children: t`Webhook deleted successfully`,
      });
      navigate(AppPath.WebhookIndexPage);
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  const { title, subtitle, confirmButtonText } =
    getDeleteCoreWebhooksConfirmationContent(1);

  return (
    <ConfirmationDialog
      dialogId={CORE_WEBHOOK_DELETE_DIALOG_ID}
      title={title}
      subtitle={subtitle}
      confirmButtonText={confirmButtonText}
      onConfirmClick={handleDelete}
    />
  );
};
