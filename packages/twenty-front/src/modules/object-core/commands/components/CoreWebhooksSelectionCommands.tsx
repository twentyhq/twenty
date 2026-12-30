import { IconTrash } from 'twenty-ui/icon';

import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { CoreWebhooksDeleteCommand } from '@/object-core/commands/components/CoreWebhooksDeleteCommand';
import { CORE_WEBHOOK_DELETE_CURRENT_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhookDeleteCurrentCommandId';
import { useCoreWebhooksCommands } from '@/object-core/commands/hooks/useCoreWebhooksCommands';
import { CORE_WEBHOOK_DELETE_DIALOG_ID } from '@/object-core/webhooks/constants/CoreWebhookDeleteDialogId';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';

export const CoreWebhooksSelectionCommands = () => {
  const {
    deleteCurrentCommandLabel,
    shouldDisplayDeleteCurrentCommand,
    deleteSelectionCommandLabel,
    shouldDisplayDeleteSelectionCommand,
  } = useCoreWebhooksCommands();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { openDialog } = useDialog();

  const handleDeleteCurrent = () => {
    closeSidePanelMenu();
    openDialog(CORE_WEBHOOK_DELETE_DIALOG_ID);
  };

  return (
    <>
      {shouldDisplayDeleteCurrentCommand && (
        <CoreObjectCommand
          id={CORE_WEBHOOK_DELETE_CURRENT_COMMAND_ID}
          label={deleteCurrentCommandLabel}
          Icon={IconTrash}
          onClick={handleDeleteCurrent}
        />
      )}
      {shouldDisplayDeleteSelectionCommand && (
        <CoreWebhooksDeleteCommand label={deleteSelectionCommandLabel} />
      )}
    </>
  );
};
