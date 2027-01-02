import { useLingui } from '@lingui/react/macro';
import { IconBrandTypescript } from 'twenty-ui/icon';

import { CORE_OBJECT_COMMAND_IDS } from '@/object-core/commands/constants/CoreObjectCommandIds';
import { CoreObjectIndexCommands } from '@/object-core/components/CoreObjectIndexCommands';
import { CoreObjectIndexContent } from '@/object-core/components/CoreObjectIndexContent';
import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { useCoreObjectsSelection } from '@/object-core/hooks/useCoreObjectsSelection';
import { useListenToCoreObjectEvents } from '@/object-core/hooks/useListenToCoreObjectEvents';
import { CORE_LOGIC_FUNCTION_FILTERS } from '@/object-core/logic-functions/constants/CoreLogicFunctionFilters';
import { CORE_LOGIC_FUNCTION_TABLE_COLUMNS } from '@/object-core/logic-functions/constants/CoreLogicFunctionTableColumns';
import {
  CORE_LOGIC_FUNCTIONS_TABLE_ID,
  useCoreLogicFunctions,
} from '@/object-core/logic-functions/hooks/useCoreLogicFunctions';
import { useCreateCoreLogicFunction } from '@/object-core/logic-functions/hooks/useCreateCoreLogicFunction';
import { coreLogicFunctionsFilterSettingsState } from '@/object-core/logic-functions/states/coreLogicFunctionsFilterSettingsState';
import { coreLogicFunctionsSelectionState } from '@/object-core/logic-functions/states/coreLogicFunctionsSelectionState';
import { getCoreLogicFunctionLink } from '@/object-core/logic-functions/utils/getCoreLogicFunctionLink';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const LogicFunctionCoreIndexContent = () => {
  const { t } = useLingui();
  const tableId = useWorkspaceSurfaceScopedComponentInstanceId(
    CORE_LOGIC_FUNCTIONS_TABLE_ID,
  );

  const {
    coreLogicFunctions,
    refetchCoreLogicFunctions,
    isInitialLoading,
    error,
  } = useCoreLogicFunctions({ tableId });

  useListenToCoreObjectEvents({
    metadataName: 'logicFunction',
    refetch: refetchCoreLogicFunctions,
  });

  const {
    createCoreLogicFunction,
    canCreateCoreLogicFunction,
    isCreatingCoreLogicFunction,
  } = useCreateCoreLogicFunction();

  const selection = useCoreObjectsSelection({
    items: coreLogicFunctions,
    selectionState: coreLogicFunctionsSelectionState,
    filterSettingsState: coreLogicFunctionsFilterSettingsState,
  });

  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  return (
    <CoreObjectIndexContent
      tableId={tableId}
      labelPlural={t`Functions`}
      icon={<IconBrandTypescript size={16} />}
      commands={
        <CoreObjectIndexCommands
          tableId={tableId}
          createCommandId={CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTIONS_CREATE}
          createCommandLabel={t`Create Function`}
          isCreateCommandVisible={
            canCreateCoreLogicFunction && selection.selectedRowCount === 0
          }
          onCreate={createCoreLogicFunction}
          isCreating={isCreatingCoreLogicFunction}
        />
      }
      columns={CORE_LOGIC_FUNCTION_TABLE_COLUMNS}
      items={coreLogicFunctions}
      getItemLink={getCoreLogicFunctionLink}
      selection={selection}
      isItemSelectable={getIsMetadataItemCustom}
      filters={CORE_LOGIC_FUNCTION_FILTERS}
      emptyState={{
        title: t`Add your first Function`,
        subTitle: t`Write code that runs from a workflow, an agent, a schedule or an HTTP request.`,
        buttonTitle: t`Add a Function`,
      }}
      noMatchState={{
        title: t`No Functions found`,
        subTitle: t`No Functions match your filters. Try removing some of them.`,
      }}
      creation={
        canCreateCoreLogicFunction
          ? {
              label: t`New Function`,
              onCreate: createCoreLogicFunction,
              isCreating: isCreatingCoreLogicFunction,
            }
          : undefined
      }
      isInitialLoading={isInitialLoading}
      error={error}
    />
  );
};

export const LogicFunctionCoreIndexPage = () => (
  <CoreObjectPermissionGate
    permissionFlag={PermissionFlagType.LOGIC_FUNCTION_READ}
  >
    <LogicFunctionCoreIndexContent />
  </CoreObjectPermissionGate>
);
