import { SidePanelCoreObjectFiltersPage } from '@/object-core/filters/components/SidePanelCoreObjectFiltersPage';
import { CORE_WEBHOOK_FILTER_FIELDS } from '@/object-core/webhooks/constants/CoreWebhookFilterFields';
import {
  CORE_WEBHOOKS_FILTER_INSTANCE_ID,
  coreWebhooksFilterSettingsState,
} from '@/object-core/webhooks/states/coreWebhooksFilterSettingsState';

export const SidePanelCoreWebhookFiltersPage = () => (
  <SidePanelCoreObjectFiltersPage
    instanceId={CORE_WEBHOOKS_FILTER_INSTANCE_ID}
    filterFields={CORE_WEBHOOK_FILTER_FIELDS}
    filterSettingsState={coreWebhooksFilterSettingsState}
  />
);
