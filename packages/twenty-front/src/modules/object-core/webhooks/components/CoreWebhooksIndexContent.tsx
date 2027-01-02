import { useLingui } from '@lingui/react/macro';
import { AppPath } from 'twenty-shared/types';
import { IconWebhook } from 'twenty-ui/icon';

import { CORE_OBJECT_COMMAND_IDS } from '@/object-core/commands/constants/CoreObjectCommandIds';
import { CoreObjectIndexCommands } from '@/object-core/components/CoreObjectIndexCommands';
import { CoreObjectIndexContent } from '@/object-core/components/CoreObjectIndexContent';
import { useCoreObjectsSelection } from '@/object-core/hooks/useCoreObjectsSelection';
import { useListenToCoreObjectEvents } from '@/object-core/hooks/useListenToCoreObjectEvents';
import { CORE_WEBHOOK_FILTERS } from '@/object-core/webhooks/constants/CoreWebhookFilters';
import { CORE_WEBHOOK_TABLE_COLUMNS } from '@/object-core/webhooks/constants/CoreWebhookTableColumns';
import { useCoreWebhookPermissions } from '@/object-core/webhooks/hooks/useCoreWebhookPermissions';
import {
  CORE_WEBHOOKS_TABLE_ID,
  useCoreWebhooks,
} from '@/object-core/webhooks/hooks/useCoreWebhooks';
import { useOpenNewCoreWebhookPage } from '@/object-core/webhooks/hooks/useOpenNewCoreWebhookPage';
import { coreWebhooksFilterSettingsState } from '@/object-core/webhooks/states/coreWebhooksFilterSettingsState';
import { coreWebhooksSelectionState } from '@/object-core/webhooks/states/coreWebhooksSelectionState';
import { getCoreWebhookLink } from '@/object-core/webhooks/utils/getCoreWebhookLink';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';

export const CoreWebhooksIndexContent = () => {
  const { t } = useLingui();
  const tableId = useWorkspaceSurfaceScopedComponentInstanceId(
    CORE_WEBHOOKS_TABLE_ID,
  );

  const { coreWebhooks, refetchCoreWebhooks, isInitialLoading, error } =
    useCoreWebhooks({ tableId });

  useListenToCoreObjectEvents({
    metadataName: 'webhook',
    refetch: refetchCoreWebhooks,
  });

  const { openNewCoreWebhookPage } = useOpenNewCoreWebhookPage();
  const { canCreate, canDelete } = useCoreWebhookPermissions();

  const selection = useCoreObjectsSelection({
    items: coreWebhooks,
    selectionState: coreWebhooksSelectionState,
    filterSettingsState: coreWebhooksFilterSettingsState,
  });

  return (
    <CoreObjectIndexContent
      tableId={tableId}
      labelPlural={t`Webhooks`}
      icon={<IconWebhook size={16} />}
      commands={
        <CoreObjectIndexCommands
          tableId={tableId}
          createCommandId={CORE_OBJECT_COMMAND_IDS.WEBHOOKS_CREATE}
          createCommandLabel={t`Create Webhook`}
          isCreateCommandVisible={canCreate && selection.selectedRowCount === 0}
          createPath={AppPath.WebhookNewPage}
        />
      }
      columns={CORE_WEBHOOK_TABLE_COLUMNS}
      items={coreWebhooks}
      getItemLink={getCoreWebhookLink}
      selection={selection}
      isItemSelectable={() => canDelete}
      filters={CORE_WEBHOOK_FILTERS}
      emptyState={{
        title: t`Add your first Webhook`,
        subTitle: t`Send a request to your endpoint each time something changes in your workspace.`,
        buttonTitle: t`Add a Webhook`,
      }}
      noMatchState={{
        title: t`No Webhooks found`,
        subTitle: t`No Webhooks match your filters. Try removing some of them.`,
      }}
      creation={
        canCreate
          ? { label: t`New Webhook`, onCreate: openNewCoreWebhookPage }
          : undefined
      }
      isInitialLoading={isInitialLoading}
      error={error}
    />
  );
};
