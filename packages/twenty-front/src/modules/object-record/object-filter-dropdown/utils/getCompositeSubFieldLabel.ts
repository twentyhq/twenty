import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { COMPOSITE_FIELD_SUB_FIELD_LABEL_MESSAGES } from '@/settings/data-model/constants/CompositeFieldSubFieldLabelMessages';
import { type CompositeFieldSubFieldName } from '@/settings/data-model/types/CompositeFieldSubFieldName';
import { type CompositeFieldType } from '@/settings/data-model/types/CompositeFieldType';

export const getCompositeSubFieldLabel = (
  compositeFieldType: CompositeFieldType,
  subFieldName: CompositeFieldSubFieldName,
): string => {
  const subFieldLabel =
    COMPOSITE_FIELD_SUB_FIELD_LABEL_MESSAGES[compositeFieldType][subFieldName];

  return isDefined(subFieldLabel) ? t(subFieldLabel) : '';
};
