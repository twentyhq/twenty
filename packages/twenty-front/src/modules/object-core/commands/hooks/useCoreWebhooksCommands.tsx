import { useLingui } from '@lingui/react/macro';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IconFilter, IconPlus, IconTrash, IconWebhook } from 'twenty-ui/icon';

import { getSelectedRecordsCountLabel } from '@/command-menu-item/utils/getSelectedRecordsCountLabel';
import { CORE_OBJECT_COMMAND_IDS } from '@/object-core/commands/constants/CoreObjectCommandIds';
import { type CoreObjectCommands } from '@/object-core/commands/types/CoreObjectCommands';
import { useOpenCoreObjectFiltersSidePanel } from '@/object-core/filters/hooks/useOpenCoreObjectFiltersSidePanel';
import { CORE_WEBHOOK_DELETE_DIALOG_ID } from '@/object-core/webhooks/constants/CoreWebhookDeleteDialogId';
import { useCoreWebhookPermissions } from '@/object-core/webhooks/hooks/useCoreWebhookPermissions';
import { useCurrentCoreWebhookId } from '@/object-core/webhooks/hooks/useCurrentCoreWebhookId';
import { useDeleteSelectedCoreWebhooks } from '@/object-core/webhooks/hooks/useDeleteSelectedCoreWebhooks';
import { useIsCoreWebhooksIndexPage } from '@/object-core/webhooks/hooks/useIsCoreWebhooksIndexPage';
import { useOpenNewCoreWebhookPage } from '@/object-core/webhooks/hooks/useOpenNewCoreWebhookPage';
import { getDeleteCoreWebhooksConfirmationContent } from '@/object-core/webhooks/utils/getDeleteCoreWebhooksConfirmationContent';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { type SidePanelGroupContext } from '@/side-panel/types/SidePanelGroupContext';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';

export const useCoreWebhooksCommands = (): CoreObjectCommands => {
  const { t } = useLingui();
  const { openDialog } = useDialog();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const { canRead, canCreate, canDelete } = useCoreWebhookPermissions();
  const isOnIndexPage = useIsCoreWebhooksIndexPage();
  const isIndexPage = isOnIndexPage && canRead;
  const isShowPage = isDefined(useCurrentCoreWebhookId()) && canRead;
  const { deleteSelectedCoreWebhooks, selectedCoreWebhookIds } =
    useDeleteSelectedCoreWebhooks();
  const selectedWebhookIds = isOnIndexPage ? selectedCoreWebhookIds : [];
  const hasSelection = isNonEmptyArray(selectedWebhookIds);

  const { openNewCoreWebhookPage } = useOpenNewCoreWebhookPage();
  const { openCoreObjectFiltersSidePanel } = useOpenCoreObjectFiltersSidePanel(
    SidePanelPages.WebhookCoreFilters,
  );

  const icon = <IconWebhook size={16} />;

  const getSelectionSectionContext = (): SidePanelGroupContext | undefined => {
    if (isShowPage) {
      return { icon, label: t`Webhook` };
    }

    return hasSelection
      ? {
          label: getSelectedRecordsCountLabel({
            objectMetadataItem: {
              labelSingular: t`Webhook`,
              labelPlural: t`Webhooks`,
            },
            numberOfSelectedRecords: selectedWebhookIds.length,
          }),
        }
      : undefined;
  };

  return {
    objectCommands: [
      {
        type: 'action',
        id: CORE_OBJECT_COMMAND_IDS.WEBHOOKS_CREATE,
        label: t`Create Webhook`,
        Icon: IconPlus,
        isAvailable: isIndexPage && !hasSelection && canCreate,
        onClick: () => {
          closeSidePanelMenu();
          openNewCoreWebhookPage();
        },
      },
      {
        type: 'action',
        id: CORE_OBJECT_COMMAND_IDS.WEBHOOKS_FILTERS,
        label: t`Filter webhooks`,
        Icon: IconFilter,
        isAvailable: isIndexPage,
        onClick: openCoreObjectFiltersSidePanel,
      },
    ],
    selectionCommands: [
      {
        type: 'action',
        id: CORE_OBJECT_COMMAND_IDS.WEBHOOK_DELETE_CURRENT,
        label: t`Delete Webhook`,
        Icon: IconTrash,
        isAvailable: isShowPage && canDelete,
        onClick: () => {
          closeSidePanelMenu();
          openDialog(CORE_WEBHOOK_DELETE_DIALOG_ID);
        },
      },
      {
        type: 'confirmation',
        id: CORE_OBJECT_COMMAND_IDS.WEBHOOKS_DELETE,
        label:
          selectedWebhookIds.length === 1
            ? t`Delete Webhook`
            : t`Delete Webhooks`,
        Icon: IconTrash,
        isAvailable: hasSelection && canDelete,
        confirmation: {
          ...getDeleteCoreWebhooksConfirmationContent(
            selectedWebhookIds.length,
          ),
          onConfirm: deleteSelectedCoreWebhooks,
        },
      },
    ],
    objectSectionContext: isIndexPage
      ? { icon, label: t`Webhooks` }
      : undefined,
    selectionSectionContext: getSelectionSectionContext(),
  };
};
