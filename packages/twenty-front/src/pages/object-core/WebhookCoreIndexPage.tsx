import { useLingui } from '@lingui/react/macro';
import { AppPath, SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconWebhook, IconPlus } from 'twenty-ui/icon';

import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { getCommandMenuIdFromRecordIndexId } from '@/command-menu-item/utils/getCommandMenuIdFromRecordIndexId';
import { CommandMenuButton } from '@/command-menu/components/CommandMenuButton';
import { CoreObjectPinnedCommandMenuItems } from '@/object-core/commands/components/CoreObjectPinnedCommandMenuItems';
import { CORE_WEBHOOKS_CREATE_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhooksCreateCommandId';
import { CoreObjectIndexPageLayout } from '@/object-core/components/CoreObjectIndexPageLayout';
import { CoreObjectTable } from '@/object-core/components/CoreObjectTable';
import { CoreObjectTableAddNewRow } from '@/object-core/components/CoreObjectTableAddNewRow';
import { CoreObjectFilterButton } from '@/object-core/filters/components/CoreObjectFilterButton';
import { hasAppliedCoreObjectFilters } from '@/object-core/filters/utils/hasAppliedCoreObjectFilters';
import { useCoreObjectsSelection } from '@/object-core/hooks/useCoreObjectsSelection';
import { CoreWebhooksPermissionGate } from '@/object-core/webhooks/components/CoreWebhooksPermissionGate';
import { CORE_WEBHOOK_FILTER_FIELDS } from '@/object-core/webhooks/constants/CoreWebhookFilterFields';
import { CORE_WEBHOOKS_DEFAULT_FILTER_SETTINGS } from '@/object-core/webhooks/constants/CoreWebhooksDefaultFilterSettings';
import { CORE_WEBHOOK_TABLE_COLUMNS } from '@/object-core/webhooks/constants/CoreWebhookTableColumns';
import {
  CORE_WEBHOOKS_INITIAL_SORT,
  CORE_WEBHOOKS_TABLE_ID,
  useCoreWebhooks,
} from '@/object-core/webhooks/hooks/useCoreWebhooks';
import { useCoreWebhookPermissions } from '@/object-core/webhooks/hooks/useCoreWebhookPermissions';
import { useListenToCoreWebhookEvents } from '@/object-core/webhooks/hooks/useListenToCoreWebhookEvents';
import { useOpenNewCoreWebhookPage } from '@/object-core/webhooks/hooks/useOpenNewCoreWebhookPage';
import { coreWebhooksFilterSettingsState } from '@/object-core/webhooks/states/coreWebhooksFilterSettingsState';
import { coreWebhooksSelectionState } from '@/object-core/webhooks/states/coreWebhooksSelectionState';
import { getCoreWebhookLink } from '@/object-core/webhooks/utils/getCoreWebhookLink';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const WebhookCoreIndexContent = () => {
  const { t } = useLingui();
  const tableId = useWorkspaceSurfaceScopedComponentInstanceId(
    CORE_WEBHOOKS_TABLE_ID,
  );

  const { coreWebhooks, refetchCoreWebhooks, isInitialLoading, error } =
    useCoreWebhooks({ tableId });

  useListenToCoreWebhookEvents({ refetch: refetchCoreWebhooks });

  const hasError = isDefined(error);

  const { openNewCoreWebhookPage } = useOpenNewCoreWebhookPage();
  const { canWrite, canDelete } = useCoreWebhookPermissions();

  const { selectedRowIds, selectedRowCount, toggleRow, selectRows } =
    useCoreObjectsSelection({
      items: coreWebhooks,
      selectionState: coreWebhooksSelectionState,
      filterSettingsState: coreWebhooksFilterSettingsState,
    });

  const coreWebhooksFilterSettings = useAtomStateValue(
    coreWebhooksFilterSettingsState,
  );

  const hasAppliedFilters = hasAppliedCoreObjectFilters({
    filterSettings: coreWebhooksFilterSettings,
    defaultFilterSettings: CORE_WEBHOOKS_DEFAULT_FILTER_SETTINGS,
    filterFields: CORE_WEBHOOK_FILTER_FIELDS,
  });

  return (
    <CoreObjectIndexPageLayout
      labelPlural={t`Webhooks`}
      icon={<IconWebhook size={16} />}
      numberOfSelectedRecords={selectedRowCount}
      actionButton={
        <>
          {canWrite && selectedRowCount === 0 && (
            <CommandMenuButton
              command={{
                key: CORE_WEBHOOKS_CREATE_COMMAND_ID,
                label: t`Create Webhook`,
                shortLabel: t`Create`,
                Icon: IconPlus,
              }}
              to={AppPath.WebhookNewPage}
              isPrimaryAction
            />
          )}
          <CoreObjectPinnedCommandMenuItems
            commandMenuInstanceId={getCommandMenuIdFromRecordIndexId(tableId)}
            containerType={CommandMenuItemContainerType.IndexPageHeader}
          />
          <CoreObjectFilterButton
            isFilterActive={hasAppliedFilters}
            filtersPage={SidePanelPages.WebhookCoreFilters}
          />
          <SidePanelToggleButton />
        </>
      }
      isInitialLoading={isInitialLoading}
      hasError={hasError}
      isEmpty={!isInitialLoading && !hasError && coreWebhooks.length === 0}
      emptyState={{
        hasAppliedFilters,
        title: hasAppliedFilters
          ? t`No Webhooks found`
          : t`Add your first Webhook`,
        subTitle: hasAppliedFilters
          ? t`No Webhooks match your filters. Try removing some of them.`
          : t`Send a request to your endpoint each time something changes in your workspace.`,
        buttonTitle: t`Add a Webhook`,
        onButtonClick: canWrite ? openNewCoreWebhookPage : undefined,
      }}
    >
      <CoreObjectTable
        tableId={tableId}
        columns={CORE_WEBHOOK_TABLE_COLUMNS}
        items={coreWebhooks}
        getItemKey={({ id }) => id}
        getItemLink={getCoreWebhookLink}
        initialSort={CORE_WEBHOOKS_INITIAL_SORT}
        selection={{
          selectedRowIds,
          onToggleRow: toggleRow,
          onToggleAllRows: selectRows,
          isItemSelectable: () => canDelete,
        }}
      />
      {canWrite && (
        <CoreObjectTableAddNewRow
          label={t`New Webhook`}
          onClick={openNewCoreWebhookPage}
          hasCheckboxColumn
        />
      )}
    </CoreObjectIndexPageLayout>
  );
};

export const WebhookCoreIndexPage = () => (
  <CoreWebhooksPermissionGate>
    <WebhookCoreIndexContent />
  </CoreWebhooksPermissionGate>
);
