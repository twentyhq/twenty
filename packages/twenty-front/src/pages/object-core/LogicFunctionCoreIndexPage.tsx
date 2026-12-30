import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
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
import { CoreObjectFilterButton } from '@/object-core/filters/components/CoreObjectFilterButton';
import { hasAppliedCoreObjectFilters } from '@/object-core/filters/utils/hasAppliedCoreObjectFilters';
import { useCoreObjectsSelection } from '@/object-core/hooks/useCoreObjectsSelection';
import { CoreLogicFunctionsPermissionGate } from '@/object-core/logic-functions/components/CoreLogicFunctionsPermissionGate';
import { CORE_LOGIC_FUNCTION_FILTER_FIELDS } from '@/object-core/logic-functions/constants/CoreLogicFunctionFilterFields';
import { CORE_LOGIC_FUNCTIONS_DEFAULT_FILTER_SETTINGS } from '@/object-core/logic-functions/constants/CoreLogicFunctionsDefaultFilterSettings';
import { CORE_LOGIC_FUNCTION_TABLE_COLUMNS } from '@/object-core/logic-functions/constants/CoreLogicFunctionTableColumns';
import {
  CORE_LOGIC_FUNCTIONS_INITIAL_SORT,
  CORE_LOGIC_FUNCTIONS_TABLE_ID,
  useCoreLogicFunctions,
} from '@/object-core/logic-functions/hooks/useCoreLogicFunctions';
import { useCreateCoreLogicFunction } from '@/object-core/logic-functions/hooks/useCreateCoreLogicFunction';
import { useListenToCoreLogicFunctionEvents } from '@/object-core/logic-functions/hooks/useListenToCoreLogicFunctionEvents';
import { coreLogicFunctionsFilterSettingsState } from '@/object-core/logic-functions/states/coreLogicFunctionsFilterSettingsState';
import { coreLogicFunctionsSelectionState } from '@/object-core/logic-functions/states/coreLogicFunctionsSelectionState';
import { getCoreLogicFunctionLink } from '@/object-core/logic-functions/utils/getCoreLogicFunctionLink';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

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

  const { selectedRowIds, selectedRowCount, toggleRow, selectRows } =
    useCoreObjectsSelection({
      items: coreLogicFunctions,
      selectionState: coreLogicFunctionsSelectionState,
      filterSettingsState: coreLogicFunctionsFilterSettingsState,
    });

  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();

  const coreLogicFunctionsFilterSettings = useAtomStateValue(
    coreLogicFunctionsFilterSettingsState,
  );

  const hasAppliedFilters = hasAppliedCoreObjectFilters({
    filterSettings: coreLogicFunctionsFilterSettings,
    defaultFilterSettings: CORE_LOGIC_FUNCTIONS_DEFAULT_FILTER_SETTINGS,
    filterFields: CORE_LOGIC_FUNCTION_FILTER_FIELDS,
  });

  return (
    <CoreObjectIndexPageLayout
      labelPlural={t`Functions`}
      icon={<IconBrandTypescript size={16} />}
      numberOfSelectedRecords={selectedRowCount}
      actionButton={
        <>
          {canCreateCoreLogicFunction && selectedRowCount === 0 && (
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
          <CoreObjectFilterButton
            isFilterActive={hasAppliedFilters}
            filtersPage={SidePanelPages.LogicFunctionCoreFilters}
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
        hasAppliedFilters,
        title: hasAppliedFilters
          ? t`No Functions found`
          : t`Add your first Function`,
        subTitle: hasAppliedFilters
          ? t`No Functions match your filters. Try removing some of them.`
          : t`Write code that runs from a workflow, an agent, a schedule or an HTTP request.`,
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
        selection={
          canCreateCoreLogicFunction
            ? {
                selectedRowIds,
                onToggleRow: toggleRow,
                onToggleAllRows: selectRows,
                isItemSelectable: getIsMetadataItemCustom,
              }
            : undefined
        }
      />
      {canCreateCoreLogicFunction && (
        <CoreObjectTableAddNewRow
          label={t`New Function`}
          onClick={createCoreLogicFunction}
          disabled={isCreatingCoreLogicFunction}
          hasCheckboxColumn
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
