import { i18n } from '@lingui/core';
import { doNotTranslate } from 'twenty-shared/i18n';

import { WEBHOOK_METADATA_OPTIONS } from '@/settings/developers/constants/WebhookMetadataOptions';
import { type WebhookForm } from '@/settings/developers/types/WebhookForm';
import { cleanAndFormatOperations } from '@/settings/developers/utils/cleanAndFormatOperations';

const WEBHOOK_ACTIONS = [
  { value: '*', label: doNotTranslate('every event') },
  { value: 'created', label: doNotTranslate('created') },
  { value: 'updated', label: doNotTranslate('updated') },
  { value: 'deleted', label: doNotTranslate('deleted') },
];

export const getWebhookEventOptions = ({
  values,
  objectMetadataItems,
}: Pick<WebhookForm, 'values' | 'objectMetadataItems'>) => {
  const entities = [
    { label: doNotTranslate('All objects'), value: '*' },
    ...objectMetadataItems.map(({ nameSingular, labelPlural }) => ({
      label: labelPlural,
      value: nameSingular,
    })),
    ...WEBHOOK_METADATA_OPTIONS.map(({ label, value }) => ({
      label: i18n._(label),
      value,
    })),
  ];
  const eventOptions = entities.flatMap((entity) =>
    WEBHOOK_ACTIONS.map((action) => ({
      value: `${entity.value}.${action.value}`,
      label: `${entity.label} ${action.label}`,
    })),
  );
  const unlistedCurrentEvents = cleanAndFormatOperations(
    values.operations,
  ).filter((event) => !eventOptions.some(({ value }) => value === event));

  return [
    ...eventOptions,
    ...unlistedCurrentEvents.map((event) => ({ value: event, label: event })),
  ];
};
