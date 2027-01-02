import { createCoreObjectFilterSettingsState } from '@/object-core/filters/utils/createCoreObjectFilterSettingsState';
import { CORE_WEBHOOKS_DEFAULT_FILTER_SETTINGS } from '@/object-core/webhooks/constants/CoreWebhooksDefaultFilterSettings';

export const coreWebhooksFilterSettingsState =
  createCoreObjectFilterSettingsState({
    key: 'coreWebhooksFilterSettingsState',
    defaultValue: CORE_WEBHOOKS_DEFAULT_FILTER_SETTINGS,
  });
