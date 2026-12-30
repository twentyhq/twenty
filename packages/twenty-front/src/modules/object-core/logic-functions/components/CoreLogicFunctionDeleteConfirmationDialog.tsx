import { useLingui } from '@lingui/react/macro';
import { AppPath } from 'twenty-shared/types';

import { usePersistLogicFunction } from '@/logic-functions/hooks/usePersistLogicFunction';
import { CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID } from '@/object-core/logic-functions/constants/CoreLogicFunctionDeleteDialogId';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useNavigateApp } from '~/hooks/useNavigateApp';

type CoreLogicFunctionDeleteConfirmationDialogProps = {
  logicFunctionId: string;
};

export const CoreLogicFunctionDeleteConfirmationDialog = ({
  logicFunctionId,
}: CoreLogicFunctionDeleteConfirmationDialogProps) => {
  const { t } = useLingui();
  const navigate = useNavigateApp();
  const { deleteLogicFunction } = usePersistLogicFunction();

  const handleDelete = async () => {
    const result = await deleteLogicFunction({
      input: { id: logicFunctionId },
    });

    if (result.status === 'successful') {
      navigate(AppPath.LogicFunctionIndexPage);
    }
  };

  return (
    <ConfirmationDialog
      dialogId={CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID}
      title={t`Delete function?`}
      subtitle={t`This permanently deletes this function. Anything that calls it will stop working. This action cannot be undone.`}
      confirmButtonText={t`Delete function`}
      onConfirmClick={handleDelete}
    />
  );
};
