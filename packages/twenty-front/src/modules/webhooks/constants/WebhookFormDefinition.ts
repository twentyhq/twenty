import { msg } from '@lingui/core/macro';
import { isString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type WebhookForm } from '@/webhooks/types/WebhookForm';
import { addEmptyOperationIfNecessary } from '@/webhooks/utils/addEmptyOperationIfNecessary';
import { cleanAndFormatOperations } from '@/webhooks/utils/cleanAndFormatOperations';
import { getWebhookEventOptions } from '@/webhooks/utils/getWebhookEventOptions';
import { parseOperationsFromStrings } from '@/webhooks/utils/parseOperationsFromStrings';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';

export const WEBHOOK_FORM_DEFINITION = {
  targetUrl: {
    label: msg`Endpoint URL`,
    ai: { type: 'TEXT', isNullable: false },
  },
  description: {
    label: msg`Description`,
    ai: { type: 'TEXT', isNullable: true },
  },
  operations: {
    label: msg`Filters`,
    ai: {
      type: 'MULTI_SELECT',
      isNullable: false,
      description: doNotTranslate('The events that send a request.'),
      getOptions: getWebhookEventOptions,
      toAiValue: cleanAndFormatOperations,
      fromAiValue: (events) =>
        Array.isArray(events) && isNonEmptyArray(events)
          ? addEmptyOperationIfNecessary(
              parseOperationsFromStrings([...new Set(events.filter(isString))]),
            )
          : undefined,
    },
  },
  roleId: {
    label: msg`Role`,
    ai: {
      type: 'SELECT',
      isNullable: false,
      getOptions: ({ roles }) =>
        roles
          .filter(({ canBeAssignedToApiKeys }) => canBeAssignedToApiKeys)
          .map(({ id, label }) => ({ value: id, label })),
    },
  },
  secret: {
    label: msg`Secret`,
    ai: 'NOT_FILLED',
  },
} as const satisfies SettingsFormDefinition<WebhookForm>;
