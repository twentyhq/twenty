import { type IconComponent } from 'twenty-ui/icon';

import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { CoreObjectConfirmationDialogCleanupEffect } from '@/object-core/commands/components/CoreObjectConfirmationDialogCleanupEffect';
import { type CoreObjectCommandConfirmation } from '@/object-core/commands/types/CoreObjectCommandConfirmation';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';

type CoreObjectConfirmationCommandProps = {
  id: string;
  label: string;
  Icon: IconComponent;
  confirmation: CoreObjectCommandConfirmation;
};

export const CoreObjectConfirmationCommand = ({
  id,
  label,
  Icon,
  confirmation: { title, subtitle, confirmButtonText, onConfirm },
}: CoreObjectConfirmationCommandProps) => {
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { openDialog } = useDialog();
  const dialogId = `${id}-confirmation`;

  const handleConfirm = () => {
    closeSidePanelMenu();
    void onConfirm();
  };

  return (
    <>
      <CoreObjectCommand
        id={id}
        label={label}
        Icon={Icon}
        onClick={() => openDialog(dialogId)}
      />
      <ConfirmationDialog
        dialogId={dialogId}
        title={title}
        subtitle={subtitle}
        confirmButtonText={confirmButtonText}
        onConfirmClick={handleConfirm}
      />
      <CoreObjectConfirmationDialogCleanupEffect dialogId={dialogId} />
    </>
  );
};
