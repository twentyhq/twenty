import { SidePanelPages } from 'twenty-shared/types';
import { IconFilter, IconPlus } from 'twenty-ui/icon';

import { CoreObjectCommand } from '@/object-core/commands/components/CoreObjectCommand';
import { useOpenCoreObjectFiltersSidePanel } from '@/object-core/filters/hooks/useOpenCoreObjectFiltersSidePanel';
import { CORE_WEBHOOKS_CREATE_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhooksCreateCommandId';
import { CORE_WEBHOOKS_FILTERS_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhooksFiltersCommandId';
import { useCoreWebhooksCommands } from '@/object-core/commands/hooks/useCoreWebhooksCommands';
import { useOpenNewCoreWebhookPage } from '@/object-core/webhooks/hooks/useOpenNewCoreWebhookPage';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const CoreWebhooksIndexCommands = () => {
  const {
    createCommandLabel,
    shouldDisplayCreateCommand,
    filtersCommandLabel,
    shouldDisplayFiltersCommand,
  } = useCoreWebhooksCommands();
  const { openNewCoreWebhookPage } = useOpenNewCoreWebhookPage();
  const { openCoreObjectFiltersSidePanel } = useOpenCoreObjectFiltersSidePanel(
    SidePanelPages.WebhookCoreFilters,
  );
  const { closeSidePanelMenu } = useSidePanelMenu();

  const handleCreate = () => {
    closeSidePanelMenu();
    openNewCoreWebhookPage();
  };

  return (
    <>
      {shouldDisplayCreateCommand && (
        <CoreObjectCommand
          id={CORE_WEBHOOKS_CREATE_COMMAND_ID}
          label={createCommandLabel}
          Icon={IconPlus}
          onClick={handleCreate}
        />
      )}
      {shouldDisplayFiltersCommand && (
        <CoreObjectCommand
          id={CORE_WEBHOOKS_FILTERS_COMMAND_ID}
          label={filtersCommandLabel}
          Icon={IconFilter}
          onClick={openCoreObjectFiltersSidePanel}
        />
      )}
    </>
  );
};
