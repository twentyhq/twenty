import { isNull } from '@sniptt/guards';

import { type NumberFormat } from '@/localization/constants/NumberFormat';
import { normalizeLocalizedNumberText } from '@/localization/utils/normalizeLocalizedNumberText';
import { PERCENTAGE_VALUE_PRECISION } from '@/object-record/record-field/ui/constants/PercentageValuePrecision';
import { type FieldNumberVariant } from '@/object-record/record-field/ui/types/FieldMetadata';
import {
  canBeCastAsNumberOrNull,
  castAsNumberOrNull,
} from '~/utils/cast-as-number-or-null';

type NumberValueToPersistResult =
  | { success: false }
  | { success: true; value: number | null };

type GetNumberValueToPersistParams = {
  newValue: string;
  numberType?: FieldNumberVariant;
  numberFormat: NumberFormat;
};

export const getNumberValueToPersist = ({
  newValue,
  numberType,
  numberFormat,
}: GetNumberValueToPersistParams): NumberValueToPersistResult => {
  const valueToCast = normalizeLocalizedNumberText({
    text: numberType === 'percentage' ? newValue.replace(/%$/, '') : newValue,
    numberFormat,
  });

  if (!canBeCastAsNumberOrNull(valueToCast)) {
    return { success: false };
  }

  const castedValue = castAsNumberOrNull(valueToCast);

  if (numberType === 'percentage' && !isNull(castedValue)) {
    return {
      success: true,
      value: parseFloat(
        (castedValue / 100).toPrecision(PERCENTAGE_VALUE_PRECISION),
      ),
    };
  }

  return { success: true, value: castedValue };
};
