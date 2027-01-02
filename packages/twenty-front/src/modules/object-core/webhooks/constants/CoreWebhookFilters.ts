import { SidePanelPages } from 'twenty-shared/types';

import { type CoreObjectFilters } from '@/object-core/filters/types/CoreObjectFilters';
import { CORE_WEBHOOK_FILTER_FIELDS } from '@/object-core/webhooks/constants/CoreWebhookFilterFields';
import { CORE_WEBHOOKS_DEFAULT_FILTER_SETTINGS } from '@/object-core/webhooks/constants/CoreWebhooksDefaultFilterSettings';
import { coreWebhooksFilterSettingsState } from '@/object-core/webhooks/states/coreWebhooksFilterSettingsState';

export const CORE_WEBHOOK_FILTERS: CoreObjectFilters = {
  instanceId: 'core-webhooks-filters',
  filterFields: CORE_WEBHOOK_FILTER_FIELDS,
  filterSettingsState: coreWebhooksFilterSettingsState,
  defaultFilterSettings: CORE_WEBHOOKS_DEFAULT_FILTER_SETTINGS,
  sidePanelPage: SidePanelPages.WebhookCoreFilters,
};
