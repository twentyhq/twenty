import { useQuery } from '@apollo/client/react';
import { useCallback, useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { CORE_LOGIC_FUNCTION_TABLE_COLUMNS } from '@/object-core/logic-functions/constants/CoreLogicFunctionTableColumns';
import { type CoreLogicFunctionTableRow } from '@/object-core/logic-functions/types/CoreLogicFunctionTableRow';
import { useSortedArray } from '@/ui/layout/table/hooks/useSortedArray';
import { type TableFieldMetadata } from '@/ui/layout/table/types/TableFieldMetadata';
import { type TableSortValue } from '@/ui/layout/table/types/TableSortValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { FindManyLogicFunctionsDocument } from '~/generated-metadata/graphql';
import { logError } from '~/utils/logError';

export const CORE_LOGIC_FUNCTIONS_TABLE_ID = 'coreLogicFunctions';

export const CORE_LOGIC_FUNCTIONS_INITIAL_SORT: TableSortValue = {
  fieldName: 'updatedAt',
  direction: 'desc',
};

const CORE_LOGIC_FUNCTIONS_SORTABLE_FIELDS =
  CORE_LOGIC_FUNCTION_TABLE_COLUMNS.flatMap(
    ({ fieldName, fieldLabel, fieldType, align }) =>
      isDefined(fieldType) ? [{ fieldName, fieldLabel, fieldType, align }] : [],
  ) satisfies TableFieldMetadata<CoreLogicFunctionTableRow>[];

export const useCoreLogicFunctions = ({ tableId }: { tableId: string }) => {
  // The metadata store keeps the previous updatedAt on updates, so the list queries the server
  const { data, loading, error, refetch } = useQuery(
    FindManyLogicFunctionsDocument,
    { fetchPolicy: 'cache-and-network' },
  );
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const rows = useMemo<CoreLogicFunctionTableRow[]>(() => {
    const applicationNameById = new Map(
      currentWorkspace?.installedApplications.map((application) => [
        application.id,
        getApplicationDisplayName({ application, currentWorkspace }),
      ]),
    );

    return (data?.findManyLogicFunctions ?? []).map((logicFunction) => ({
      ...logicFunction,
      applicationName:
        applicationNameById.get(logicFunction.applicationId ?? '') ?? '',
    }));
  }, [data?.findManyLogicFunctions, currentWorkspace]);

  const tableMetadata = useMemo(
    () => ({
      tableId,
      fields: CORE_LOGIC_FUNCTIONS_SORTABLE_FIELDS,
      initialSort: CORE_LOGIC_FUNCTIONS_INITIAL_SORT,
    }),
    [tableId],
  );

  const refetchCoreLogicFunctions = useCallback(() => {
    void refetch().catch(logError);
  }, [refetch]);

  return {
    refetchCoreLogicFunctions,
    error,
    coreLogicFunctions: useSortedArray(rows, tableMetadata),
    isInitialLoading: loading && !isDefined(data),
  };
};
