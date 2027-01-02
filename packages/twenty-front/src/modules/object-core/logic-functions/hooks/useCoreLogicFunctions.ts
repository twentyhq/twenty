import { useQuery } from '@apollo/client/react';
import { useCallback, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { CORE_LOGIC_FUNCTION_TABLE_COLUMNS } from '@/object-core/logic-functions/constants/CoreLogicFunctionTableColumns';
import { coreLogicFunctionsFilterSettingsState } from '@/object-core/logic-functions/states/coreLogicFunctionsFilterSettingsState';
import { getCoreLogicFunctionTableRows } from '@/object-core/logic-functions/utils/getCoreLogicFunctionTableRows';
import { isCoreLogicFunctionMatchingFilterSettings } from '@/object-core/logic-functions/utils/isCoreLogicFunctionMatchingFilterSettings';
import { useSortedCoreObjects } from '@/object-core/hooks/useSortedCoreObjects';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { FindManyLogicFunctionsDocument } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

export const CORE_LOGIC_FUNCTIONS_TABLE_ID = 'coreLogicFunctions';

export const useCoreLogicFunctions = ({ tableId }: { tableId: string }) => {
  // The metadata store keeps the previous updatedAt on updates, so the list queries the server
  const { data, loading, error, refetch } = useQuery(
    FindManyLogicFunctionsDocument,
    { fetchPolicy: 'cache-and-network' },
  );
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const coreLogicFunctionsFilterSettings = useAtomStateValue(
    coreLogicFunctionsFilterSettingsState,
  );

  const rows = useMemo(
    () =>
      getCoreLogicFunctionTableRows({
        logicFunctions: (data?.findManyLogicFunctions ?? []).filter(
          (logicFunction) =>
            isCoreLogicFunctionMatchingFilterSettings({
              logicFunction,
              filterSettings: coreLogicFunctionsFilterSettings,
            }),
        ),
        currentWorkspace,
      }),
    [
      data?.findManyLogicFunctions,
      currentWorkspace,
      coreLogicFunctionsFilterSettings,
    ],
  );

  const refetchCoreLogicFunctions = useCallback(() => {
    void refetch().catch(logError);
  }, [refetch]);

  return {
    refetchCoreLogicFunctions,
    error,
    coreLogicFunctions: useSortedCoreObjects({
      tableId,
      columns: CORE_LOGIC_FUNCTION_TABLE_COLUMNS,
      items: rows,
    }),
    isInitialLoading: loading && !isDefined(data),
  };
};
