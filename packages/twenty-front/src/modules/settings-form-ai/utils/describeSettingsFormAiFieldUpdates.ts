import { doNotTranslate } from 'twenty-shared/i18n';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type SettingsFormAiFieldUpdateOutcome } from '@/settings-form-ai/types/SettingsFormAiFieldUpdateOutcome';

const describeFieldUpdate = ({
  fieldName,
  status,
}: Pick<SettingsFormAiFieldUpdateOutcome, 'fieldName' | 'status'>): string =>
  ({
    APPLIED: doNotTranslate(`${fieldName} applied`),
    REJECTED_EDITED_BY_USER: doNotTranslate(
      `${fieldName} rejected, the person had edited it`,
    ),
    REJECTED_UNKNOWN_ICON: doNotTranslate(
      `${fieldName} rejected, no icon has that name`,
    ),
    REJECTED_BY_FORM: doNotTranslate(
      `${fieldName} rejected, the form does not accept that value`,
    ),
  })[status];

export const describeSettingsFormAiFieldUpdates = (
  fieldUpdates: Pick<
    SettingsFormAiFieldUpdateOutcome,
    'fieldName' | 'status'
  >[],
): string =>
  isNonEmptyArray(fieldUpdates)
    ? doNotTranslate(
        `[Form updates: ${fieldUpdates.map(describeFieldUpdate).join('; ')}]`,
      )
    : '';
