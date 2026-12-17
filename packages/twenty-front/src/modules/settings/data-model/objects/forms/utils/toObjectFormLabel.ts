import { isNonEmptyString } from '@sniptt/guards';
import { type SettingsFormAiValue } from 'twenty-shared/ai';
import { capitalize } from 'twenty-shared/utils';

import { OBJECT_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/ObjectNameMaximumLength';

export const toObjectFormLabel = (label: SettingsFormAiValue) =>
  isNonEmptyString(label)
    ? capitalize(label.slice(0, OBJECT_NAME_MAXIMUM_LENGTH))
    : undefined;
