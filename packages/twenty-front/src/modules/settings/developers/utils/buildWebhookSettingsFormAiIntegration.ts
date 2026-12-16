import { i18n } from '@lingui/core';
import { t } from '@lingui/core/macro';
import { isNonEmptyString, isString, isUndefined } from '@sniptt/guards';
import { type SettingsFormAiForm } from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { WEBHOOK_METADATA_OPTIONS } from '@/settings/developers/constants/WebhookMetadataOptions';
import { addEmptyOperationIfNecessary } from '@/settings/developers/utils/addEmptyOperationIfNecessary';
import { cleanAndFormatOperations } from '@/settings/developers/utils/cleanAndFormatOperations';
import { parseOperationsFromStrings } from '@/settings/developers/utils/parseOperationsFromStrings';
import { type WebhookFormValues } from '@/settings/developers/validation-schemas/webhookFormSchema';
import {
  type Role,
  SettingsFormAiFormType,
} from '~/generated-metadata/graphql';

export type WebhookSettingsFormAiValues = Omit<WebhookFormValues, 'secret'>;

const WEBHOOK_ACTIONS = [
  { value: '*', label: doNotTranslate('every event') },
  { value: 'created', label: doNotTranslate('created') },
  { value: 'updated', label: doNotTranslate('updated') },
  { value: 'deleted', label: doNotTranslate('deleted') },
];

const getEventOptions = ({
  objectMetadataItems,
  currentEvents,
}: {
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelPlural'
  >[];
  currentEvents: string[];
}) => {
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
  const unlistedCurrentEvents = currentEvents.filter(
    (event) => !eventOptions.some(({ value }) => value === event),
  );

  return [
    ...eventOptions,
    ...unlistedCurrentEvents.map((event) => ({ value: event, label: event })),
  ];
};

export const buildWebhookSettingsFormAiIntegration = ({
  values,
  isNewWebhook,
  objectMetadataItems,
  roles,
  validationErrors,
  onUpdate,
}: {
  values: WebhookSettingsFormAiValues;
  isNewWebhook: boolean;
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelPlural'
  >[];
  roles: Pick<Role, 'id' | 'label' | 'canBeAssignedToApiKeys'>[];
  validationErrors: SettingsFormAiForm['validationErrors'];
  onUpdate: (update: Partial<WebhookSettingsFormAiValues>) => void;
}): SettingsFormAiIntegration => {
  const events = cleanAndFormatOperations(values.operations);

  return {
    formType: SettingsFormAiFormType.WEBHOOK,
    examplePrompt: isNewWebhook
      ? t`What should this webhook send, and where?`
      : t`What should change on this webhook?`,
    editableFields: [
      {
        name: 'targetUrl',
        label: t`Endpoint URL`,
        type: 'TEXT',
        isNullable: false,
      },
      {
        name: 'description',
        label: t`Description`,
        type: 'TEXT',
        isNullable: true,
      },
      {
        name: 'events',
        label: t`Filters`,
        description: doNotTranslate('The events that send a request.'),
        type: 'MULTI_SELECT',
        isNullable: false,
        options: getEventOptions({
          objectMetadataItems,
          currentEvents: events,
        }),
      },
      {
        name: 'roleId',
        label: t`Role`,
        type: 'SELECT',
        isNullable: false,
        options: roles
          .filter(({ canBeAssignedToApiKeys }) => canBeAssignedToApiKeys)
          .map(({ id, label }) => ({ value: id, label })),
      },
    ],
    values: {
      targetUrl: isNonEmptyString(values.targetUrl) ? values.targetUrl : null,
      description: isNonEmptyString(values.description)
        ? values.description
        : null,
      events,
      roleId: isNonEmptyString(values.roleId) ? values.roleId : null,
    },
    validationErrors,
    context: { isNewWebhook },
    onUpdate: (update) =>
      onUpdate({
        ...(isNonEmptyString(update.targetUrl) && {
          targetUrl: update.targetUrl,
        }),
        ...(!isUndefined(update.description) && {
          description: isString(update.description) ? update.description : '',
        }),
        ...(Array.isArray(update.events) && {
          operations: addEmptyOperationIfNecessary(
            parseOperationsFromStrings([
              ...new Set(update.events.filter(isString)),
            ]),
          ),
        }),
        ...(isNonEmptyString(update.roleId) && { roleId: update.roleId }),
      }),
  };
};
