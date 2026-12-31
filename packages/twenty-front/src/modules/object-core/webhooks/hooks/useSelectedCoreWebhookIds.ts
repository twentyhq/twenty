import { useIsCoreWebhooksIndexPage } from '@/object-core/webhooks/hooks/useIsCoreWebhooksIndexPage';
import { coreWebhooksFilterSettingsState } from '@/object-core/webhooks/states/coreWebhooksFilterSettingsState';
import { coreWebhooksSelectionState } from '@/object-core/webhooks/states/coreWebhooksSelectionState';
import { useSelectedCoreObjectIds } from '@/object-core/hooks/useSelectedCoreObjectIds';

export const useSelectedCoreWebhookIds = () => {
  const isCoreWebhooksIndexPage = useIsCoreWebhooksIndexPage();
  const selectedCoreWebhookIds = useSelectedCoreObjectIds({
    selectionState: coreWebhooksSelectionState,
    filterSettingsState: coreWebhooksFilterSettingsState,
  });

  return isCoreWebhooksIndexPage ? selectedCoreWebhookIds : [];
};
