import { doNotTranslate } from 'twenty-shared/i18n';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type SettingsFormAiFieldUpdateOutcome } from '@/settings-form-ai/types/SettingsFormAiFieldUpdateOutcome';

const describeFieldUpdate = ({
  fieldName,
  status,
}: Pick<SettingsFormAiFieldUpdateOutcome, 'fieldName' | 'status'>): string =>
  status === 'APPLIED'
    ? doNotTranslate(`${fieldName} applied`)
    : doNotTranslate(`${fieldName} rejected, the person had edited it`);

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
