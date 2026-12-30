import { useState } from 'react';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { usePersistLogicFunction } from '@/logic-functions/hooks/usePersistLogicFunction';
import { useToast } from 'twenty-ui/components/feedback';
import { useLingui } from '@lingui/react/macro';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useCreateTool = () => {
  const { t } = useLingui();
  const navigate = useNavigateApp();
  const { enqueueToast } = useToast();
  const { createLogicFunction } = usePersistLogicFunction();
  const [isCreatingTool, setIsCreatingTool] = useState(false);

  const handleCreateTool = async () => {
    setIsCreatingTool(true);
    try {
      const result = await createLogicFunction({
        input: {
          name: 'new-tool',
          toolTriggerSettings: {
            inputSchema: { type: 'object', properties: {} },
          },
        },
      });

      // Failure path already surfaces its own toast from usePersistLogicFunction.
      if (result.status !== 'successful' || !isDefined(result.response?.data)) {
        return;
      }

      enqueueToast({ status: 'success', children: t`Tool created` });

      navigate(AppPath.LogicFunctionShowPage, {
        logicFunctionId: result.response.data.createOneLogicFunction.id,
      });
    } finally {
      setIsCreatingTool(false);
    }
  };

  return { handleCreateTool, isCreatingTool };
};
