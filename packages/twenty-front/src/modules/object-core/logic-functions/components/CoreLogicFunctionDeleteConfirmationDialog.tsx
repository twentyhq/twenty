import { AppPath } from 'twenty-shared/types';

import { usePersistLogicFunction } from '@/logic-functions/hooks/usePersistLogicFunction';
import { CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID } from '@/object-core/logic-functions/constants/CoreLogicFunctionDeleteDialogId';
import { getDeleteCoreLogicFunctionsConfirmationContent } from '@/object-core/logic-functions/utils/getDeleteCoreLogicFunctionsConfirmationContent';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useNavigateApp } from '~/hooks/useNavigateApp';

type CoreLogicFunctionDeleteConfirmationDialogProps = {
  logicFunctionId: string;
};

export const CoreLogicFunctionDeleteConfirmationDialog = ({
  logicFunctionId,
}: CoreLogicFunctionDeleteConfirmationDialogProps) => {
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

  const { title, subtitle, confirmButtonText } =
    getDeleteCoreLogicFunctionsConfirmationContent(1);

  return (
    <ConfirmationDialog
      dialogId={CORE_LOGIC_FUNCTION_DELETE_DIALOG_ID}
      title={title}
      subtitle={subtitle}
      confirmButtonText={confirmButtonText}
      onConfirmClick={handleDelete}
    />
  );
};
