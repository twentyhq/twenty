import { IconTrash } from 'twenty-ui/icon';

import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { CoreObjectConfirmationDialogCleanupEffect } from '@/object-core/commands/components/CoreObjectConfirmationDialogCleanupEffect';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';

type CoreObjectsDeleteCommandProps = {
  commandId: string;
  dialogId: string;
  label: string;
  confirmationContent: {
    title: string;
    subtitle: string;
    confirmButtonText: string;
  };
  onConfirm: () => Promise<unknown>;
};

export const CoreObjectsDeleteCommand = ({
  commandId,
  dialogId,
  label,
  confirmationContent,
  onConfirm,
}: CoreObjectsDeleteCommandProps) => {
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { openDialog } = useDialog();

  const handleConfirm = () => {
    closeSidePanelMenu();
    void onConfirm();
  };

  return (
    <>
      <CoreObjectCommand
        id={commandId}
        label={label}
        Icon={IconTrash}
        onClick={() => openDialog(dialogId)}
      />
      <ConfirmationDialog
        dialogId={dialogId}
        title={confirmationContent.title}
        subtitle={confirmationContent.subtitle}
        confirmButtonText={confirmationContent.confirmButtonText}
        onConfirmClick={handleConfirm}
      />
      <CoreObjectConfirmationDialogCleanupEffect dialogId={dialogId} />
    </>
  );
};
