import { useCallback, useState } from 'react';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { usePersistLogicFunction } from '@/logic-functions/hooks/usePersistLogicFunction';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useCreateCoreLogicFunction = () => {
  const canCreateCoreLogicFunction = useHasPermissionFlag(
    PermissionFlagType.LOGIC_FUNCTION_CREATE,
  );
  const { createLogicFunction } = usePersistLogicFunction();
  const [isCreatingCoreLogicFunction, setIsCreatingCoreLogicFunction] =
    useState(false);
  const navigate = useNavigateApp();

  const createCoreLogicFunction = useCallback(async () => {
    if (isCreatingCoreLogicFunction || !canCreateCoreLogicFunction) {
      return;
    }

    setIsCreatingCoreLogicFunction(true);

    const result = await createLogicFunction({
      input: { name: 'new-function' },
    });

    setIsCreatingCoreLogicFunction(false);

    if (result.status !== 'successful' || !isDefined(result.response.data)) {
      return;
    }

    navigate(AppPath.LogicFunctionShowPage, {
      logicFunctionId: result.response.data.createOneLogicFunction.id,
    });
  }, [
    canCreateCoreLogicFunction,
    createLogicFunction,
    isCreatingCoreLogicFunction,
    navigate,
  ]);

  return {
    createCoreLogicFunction,
    canCreateCoreLogicFunction,
    isCreatingCoreLogicFunction,
  };
};
