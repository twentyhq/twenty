import { useDeleteSelectedCoreWebhooks } from '@/object-core/webhooks/hooks/useDeleteSelectedCoreWebhooks';
import { getDeleteCoreWebhooksConfirmationContent } from '@/object-core/webhooks/utils/getDeleteCoreWebhooksConfirmationContent';
import { CoreObjectsDeleteCommand } from '@/object-core/commands/components/CoreObjectsDeleteCommand';
import { CORE_WEBHOOKS_DELETE_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhooksDeleteCommandId';
import { CORE_WEBHOOKS_DELETE_CONFIRMATION_DIALOG_ID } from '@/object-core/commands/constants/CoreWebhooksDeleteConfirmationDialogId';

type CoreWebhooksDeleteCommandProps = {
  label: string;
};

export const CoreWebhooksDeleteCommand = ({
  label,
}: CoreWebhooksDeleteCommandProps) => {
  const { deleteSelectedCoreWebhooks, selectedCoreWebhookIds } =
    useDeleteSelectedCoreWebhooks();

  const deleteConfirmation = getDeleteCoreWebhooksConfirmationContent(
    selectedCoreWebhookIds.length,
  );

  return (
    <CoreObjectsDeleteCommand
      commandId={CORE_WEBHOOKS_DELETE_COMMAND_ID}
      dialogId={CORE_WEBHOOKS_DELETE_CONFIRMATION_DIALOG_ID}
      label={label}
      title={deleteConfirmation.title}
      subtitle={deleteConfirmation.subtitle}
      confirmButtonText={deleteConfirmation.confirmButtonText}
      onConfirm={deleteSelectedCoreWebhooks}
    />
  );
};
