import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconBrandTypescript, IconPlus } from 'twenty-ui/icon';

import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { getCommandMenuIdFromRecordIndexId } from '@/command-menu-item/utils/getCommandMenuIdFromRecordIndexId';
import { CommandMenuButton } from '@/command-menu/components/CommandMenuButton';
import { CoreObjectPinnedCommandMenuItems } from '@/object-core/commands/components/CoreObjectPinnedCommandMenuItems';
import { CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsCreateCommandId';
import { CoreObjectIndexPageLayout } from '@/object-core/components/CoreObjectIndexPageLayout';
import { CoreObjectTable } from '@/object-core/components/CoreObjectTable';
import { CoreObjectTableAddNewRow } from '@/object-core/components/CoreObjectTableAddNewRow';
import { CoreLogicFunctionsPermissionGate } from '@/object-core/logic-functions/components/CoreLogicFunctionsPermissionGate';
import { CORE_LOGIC_FUNCTION_TABLE_COLUMNS } from '@/object-core/logic-functions/constants/CoreLogicFunctionTableColumns';
import {
  CORE_LOGIC_FUNCTIONS_INITIAL_SORT,
  CORE_LOGIC_FUNCTIONS_TABLE_ID,
  useCoreLogicFunctions,
} from '@/object-core/logic-functions/hooks/useCoreLogicFunctions';
import { useCreateCoreLogicFunction } from '@/object-core/logic-functions/hooks/useCreateCoreLogicFunction';
import { useListenToCoreLogicFunctionEvents } from '@/object-core/logic-functions/hooks/useListenToCoreLogicFunctionEvents';
import { getCoreLogicFunctionLink } from '@/object-core/logic-functions/utils/getCoreLogicFunctionLink';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';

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

  useListenToCoreLogicFunctionEvents({ refetch: refetchCoreLogicFunctions });

  const hasError = isDefined(error);

  const {
    createCoreLogicFunction,
    canCreateCoreLogicFunction,
    isCreatingCoreLogicFunction,
  } = useCreateCoreLogicFunction();

  return (
    <CoreObjectIndexPageLayout
      labelPlural={t`Functions`}
      icon={<IconBrandTypescript size={16} />}
      actionButton={
        <>
          {canCreateCoreLogicFunction && (
            <CommandMenuButton
              command={{
                key: CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID,
                label: t`Create Function`,
                shortLabel: t`Create`,
                Icon: IconPlus,
              }}
              onClick={createCoreLogicFunction}
              loading={isCreatingCoreLogicFunction}
              isPrimaryAction
            />
          )}
          <CoreObjectPinnedCommandMenuItems
            commandMenuInstanceId={getCommandMenuIdFromRecordIndexId(tableId)}
            containerType={CommandMenuItemContainerType.IndexPageHeader}
          />
          <SidePanelToggleButton />
        </>
      }
      isInitialLoading={isInitialLoading}
      hasError={hasError}
      isEmpty={
        !isInitialLoading && !hasError && coreLogicFunctions.length === 0
      }
      emptyState={{
        title: t`Add your first Function`,
        subTitle: t`Write code that runs from a workflow, an agent, a schedule or an HTTP request.`,
        buttonTitle: t`Add a Function`,
        onButtonClick: canCreateCoreLogicFunction
          ? createCoreLogicFunction
          : undefined,
      }}
    >
      <CoreObjectTable
        tableId={tableId}
        columns={CORE_LOGIC_FUNCTION_TABLE_COLUMNS}
        items={coreLogicFunctions}
        getItemKey={({ id }) => id}
        getItemLink={getCoreLogicFunctionLink}
        initialSort={CORE_LOGIC_FUNCTIONS_INITIAL_SORT}
      />
      {canCreateCoreLogicFunction && (
        <CoreObjectTableAddNewRow
          label={t`New Function`}
          onClick={createCoreLogicFunction}
          disabled={isCreatingCoreLogicFunction}
        />
      )}
    </CoreObjectIndexPageLayout>
  );
};

export const LogicFunctionCoreIndexPage = () => (
  <CoreLogicFunctionsPermissionGate>
    <LogicFunctionCoreIndexContent />
  </CoreLogicFunctionsPermissionGate>
);
