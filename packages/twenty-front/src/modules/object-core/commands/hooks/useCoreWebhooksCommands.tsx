import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { IconWebhook } from 'twenty-ui/icon';

import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { type CommandMenuItemSectionContext } from '@/command-menu-item/types/CommandMenuItemSectionContext';
import { getSelectedRecordsCountLabel } from '@/command-menu-item/utils/getSelectedRecordsCountLabel';
import { CORE_WEBHOOK_DELETE_CURRENT_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhookDeleteCurrentCommandId';
import { CORE_WEBHOOKS_CREATE_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhooksCreateCommandId';
import { CORE_WEBHOOKS_DELETE_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhooksDeleteCommandId';
import { CORE_WEBHOOKS_FILTERS_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhooksFiltersCommandId';
import { isMatchingSidePanelSearch } from '@/object-core/commands/utils/isMatchingSidePanelSearch';
import { useCoreWebhookPermissions } from '@/object-core/webhooks/hooks/useCoreWebhookPermissions';
import { useCurrentCoreWebhookId } from '@/object-core/webhooks/hooks/useCurrentCoreWebhookId';
import { useIsCoreWebhooksIndexPage } from '@/object-core/webhooks/hooks/useIsCoreWebhooksIndexPage';
import { useSelectedCoreWebhookIds } from '@/object-core/webhooks/hooks/useSelectedCoreWebhookIds';
import { sidePanelSearchState } from '@/side-panel/states/sidePanelSearchState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useCoreWebhooksCommands = () => {
  const { t } = useLingui();
  const { isInPreviewMode } = useContext(CommandMenuContext);
  const sidePanelSearch = useAtomStateValue(sidePanelSearchState);
  const { canRead, canCreate, canDelete } = useCoreWebhookPermissions();
  const isIndexPage = useIsCoreWebhooksIndexPage() && canRead;
  const isShowPage = isDefined(useCurrentCoreWebhookId()) && canRead;
  const selectedCoreWebhookIds = useSelectedCoreWebhookIds();
  const hasSelection = isNonEmptyArray(selectedCoreWebhookIds);

  const isDisplayable = (label: string) =>
    !isInPreviewMode && isMatchingSidePanelSearch({ label, sidePanelSearch });

  const createCommandLabel = t`Create Webhook`;
  const shouldDisplayCreateCommand =
    isIndexPage &&
    !hasSelection &&
    canCreate &&
    isDisplayable(createCommandLabel);

  const filtersCommandLabel = t`Filter webhooks`;
  const shouldDisplayFiltersCommand =
    isIndexPage && isDisplayable(filtersCommandLabel);

  const deleteCurrentCommandLabel = t`Delete Webhook`;
  const shouldDisplayDeleteCurrentCommand =
    isShowPage && canDelete && isDisplayable(deleteCurrentCommandLabel);

  const deleteSelectionCommandLabel =
    selectedCoreWebhookIds.length === 1
      ? t`Delete Webhook`
      : t`Delete Webhooks`;
  const shouldDisplayDeleteSelectionCommand =
    hasSelection && canDelete && isDisplayable(deleteSelectionCommandLabel);

  const icon = <IconWebhook size={16} />;

  const coreWebhooksObjectSectionContext:
    | CommandMenuItemSectionContext
    | undefined = isIndexPage ? { icon, label: t`Webhooks` } : undefined;

  const getSelectionSectionContext = ():
    | CommandMenuItemSectionContext
    | undefined => {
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
            numberOfSelectedRecords: selectedCoreWebhookIds.length,
          }),
        }
      : undefined;
  };

  return {
    createCommandLabel,
    shouldDisplayCreateCommand,
    filtersCommandLabel,
    shouldDisplayFiltersCommand,
    deleteCurrentCommandLabel,
    shouldDisplayDeleteCurrentCommand,
    deleteSelectionCommandLabel,
    shouldDisplayDeleteSelectionCommand,
    coreWebhooksObjectSectionContext,
    coreWebhooksSelectionSectionContext: getSelectionSectionContext(),
    coreWebhooksIndexCommandIds: [
      ...(shouldDisplayCreateCommand ? [CORE_WEBHOOKS_CREATE_COMMAND_ID] : []),
      ...(shouldDisplayFiltersCommand
        ? [CORE_WEBHOOKS_FILTERS_COMMAND_ID]
        : []),
    ],
    coreWebhooksSelectionCommandIds: [
      ...(shouldDisplayDeleteCurrentCommand
        ? [CORE_WEBHOOK_DELETE_CURRENT_COMMAND_ID]
        : []),
      ...(shouldDisplayDeleteSelectionCommand
        ? [CORE_WEBHOOKS_DELETE_COMMAND_ID]
        : []),
    ],
  };
};
