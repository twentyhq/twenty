import { useLingui } from '@lingui/react/macro';

import { NAVIGATION_MENU_RESET_HOME_DIALOG_ID } from '@/navigation-menu-item/edit/reset-home/constants/NavigationMenuResetHomeDialogId';
import { useResetNavigationMenuHomeToDefault } from '@/navigation-menu-item/edit/reset-home/hooks/useResetNavigationMenuHomeToDefault';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';

export const NavigationMenuResetHomeConfirmationDialog = () => {
  const { t } = useLingui();
  const { resetNavigationMenuHomeToDefault } =
    useResetNavigationMenuHomeToDefault();

  return (
    <ConfirmationDialog
      dialogId={NAVIGATION_MENU_RESET_HOME_DIALOG_ID}
      title={t`Reset Home to default`}
      subtitle={t`Home gets its default name, icon, sections and items back. What you added to Home is deleted, along with unsaved sidebar changes. This action cannot be undone.`}
      onConfirmClick={resetNavigationMenuHomeToDefault}
      confirmButtonText={t`Reset`}
      confirmButtonColor="danger"
    />
  );
};
