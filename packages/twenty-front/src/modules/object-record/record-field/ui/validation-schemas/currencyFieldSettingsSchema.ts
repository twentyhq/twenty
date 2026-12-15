import { CURRENCY_MAXIMUM_DECIMALS } from '@/object-record/record-field/ui/constants/CurrencyMaximumDecimals';
import { fieldMetadataCurrencyFormat } from '@/object-record/record-field/ui/types/FieldMetadata';
import { z } from 'zod';

export const currencyFieldSettingsSchema = z.object({
  format: z.enum(fieldMetadataCurrencyFormat),
  decimals: z.number().int().min(0).max(CURRENCY_MAXIMUM_DECIMALS).optional(),
});
