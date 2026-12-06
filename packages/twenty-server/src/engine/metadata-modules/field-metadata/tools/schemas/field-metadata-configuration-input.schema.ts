import { FIELD_METADATA_FORMULA_EVALUATIONS } from 'twenty-shared/constants';
import { z } from 'zod';

import {
  FORMULA_CURRENCY_CODE_EXPRESSION_DESCRIPTION,
  FORMULA_EVALUATION_DESCRIPTION,
  FORMULA_DESCRIPTION,
  FORMULA_EXPRESSION_TO_SAVE_DESCRIPTION,
} from 'src/engine/metadata-modules/field-metadata/tools/constants/formula-description.constant';
import { FIELD_SETTINGS_DESCRIPTION } from 'src/engine/metadata-modules/field-metadata/tools/constants/field-settings-description.constant';
import { SELECT_OPTIONS_DESCRIPTION } from 'src/engine/metadata-modules/field-metadata/tools/constants/select-options-description.constant';

const fieldMetadataOptionInputSchema = z.looseObject({
  id: z.string().optional().describe('Option ID, keep it when updating'),
  label: z.string().describe('Display label'),
  value: z.string().describe('Stored value (SCREAMING_SNAKE_CASE)'),
  position: z.number().optional().describe('Position in the list'),
  color: z.string().nullable().optional().describe('Tag color'),
  isActive: z.boolean().optional().describe('Whether it can still be picked'),
});

export const fieldMetadataDefaultValueInputSchema = z
  .union([
    z.string(),
    z.number(),
    z.boolean(),
    z.array(z.unknown()),
    z.record(z.string(), z.unknown()),
    z.null(),
  ])
  .meta({ type: ['string', 'number', 'boolean', 'array', 'object', 'null'] })
  .optional()
  .describe(
    'Default value. Text and select values are quoted strings (e.g. "\'OPTION_A\'"), multi-select an array of them, composite fields an object of subfields.',
  );

export const fieldMetadataOptionsInputSchema = z
  .array(fieldMetadataOptionInputSchema)
  .nullable()
  .meta({ type: ['array', 'null'] })
  .optional()
  .describe(SELECT_OPTIONS_DESCRIPTION);

export const fieldMetadataFormulaInputSchema = z
  .object({
    expression: z.string().describe(FORMULA_EXPRESSION_TO_SAVE_DESCRIPTION),
    currencyCodeExpression: z
      .string()
      .optional()
      .describe(FORMULA_CURRENCY_CODE_EXPRESSION_DESCRIPTION),
    evaluation: z
      .enum(FIELD_METADATA_FORMULA_EVALUATIONS)
      .optional()
      .describe(FORMULA_EVALUATION_DESCRIPTION),
  })
  .nullable()
  .meta({ type: ['object', 'null'] })
  .optional()
  .describe(FORMULA_DESCRIPTION);

export const fieldMetadataSettingsInputSchema = z
  .record(z.string(), z.unknown())
  .nullable()
  .meta({ type: ['object', 'null'] })
  .optional()
  .describe(FIELD_SETTINGS_DESCRIPTION);
