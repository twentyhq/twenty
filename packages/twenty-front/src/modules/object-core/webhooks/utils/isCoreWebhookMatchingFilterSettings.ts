import { isMatchingCoreObjectFilterSettings } from '@/object-core/filters/utils/isMatchingCoreObjectFilterSettings';
import { isMatchingCoreObjectTextFilterRule } from '@/object-core/filters/utils/isMatchingCoreObjectTextFilterRule';
import { CORE_WEBHOOK_FILTER_FIELDS } from '@/object-core/webhooks/constants/CoreWebhookFilterFields';
import { type CoreWebhookTableRow } from '@/object-core/webhooks/types/CoreWebhookTableRow';
import { getCoreWebhookEventsText } from '@/object-core/webhooks/utils/getCoreWebhookEventsText';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';

export const isCoreWebhookMatchingFilterSettings = ({
  webhook,
  filterSettings,
}: {
  webhook: Pick<
    CoreWebhookTableRow,
    'targetUrl' | 'operations' | 'description'
  >;
  filterSettings: FilterSettings;
}): boolean => {
  const getFilteredText = (filterFieldKey: string) => {
    switch (filterFieldKey) {
      case 'EVENTS':
        return getCoreWebhookEventsText(webhook.operations);
      case 'DESCRIPTION':
        return webhook.description ?? '';
      default:
        return webhook.targetUrl;
    }
  };

  return isMatchingCoreObjectFilterSettings({
    filterSettings,
    filterFields: CORE_WEBHOOK_FILTER_FIELDS,
    isMatchingRule: (stepFilter) =>
      isMatchingCoreObjectTextFilterRule({
        text: getFilteredText(stepFilter.stepOutputKey),
        stepFilter,
      }),
  });
};
