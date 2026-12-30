import { useEffect } from 'react';

import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';

type CoreObjectConfirmationDialogCleanupEffectProps = {
  dialogId: string;
};

export const CoreObjectConfirmationDialogCleanupEffect = ({
  dialogId,
}: CoreObjectConfirmationDialogCleanupEffectProps) => {
  const { closeDialog } = useDialog();

  useEffect(() => () => closeDialog(dialogId), [closeDialog, dialogId]);

  return null;
};
