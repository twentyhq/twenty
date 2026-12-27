import { isString } from '@sniptt/guards';

import { DEFAULT_DECIMAL_VALUE } from '@/localization/utils/formatNumber';
import { type SettingsFormFieldAi } from '@/settings/types/SettingsFormDefinition';

export const getDecimalsFieldAi = (maximumDecimals: number) => {
  const decimalValues = Array.from(
    { length: maximumDecimals + 1 },
    (_, decimals) => String(decimals),
  );

  return {
    type: 'SELECT',
    isNullable: false,
    getOptions: () => decimalValues.map((value) => ({ value, label: value })),
    toAiValue: (decimals) => String(decimals ?? DEFAULT_DECIMAL_VALUE),
    fromAiValue: (decimals) =>
      isString(decimals) && decimalValues.includes(decimals)
        ? Number(decimals)
        : undefined,
  } as const satisfies SettingsFormFieldAi<
    number | null | undefined,
    { values: object }
  >;
};
