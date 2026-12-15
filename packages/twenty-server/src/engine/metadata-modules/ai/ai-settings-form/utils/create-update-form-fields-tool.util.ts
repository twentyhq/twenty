import { isNonEmptyString, isString, isUndefined } from '@sniptt/guards';
import {
  type SettingsFormAiEditableField,
  type SettingsFormAiForm,
  type SettingsFormAiValue,
} from 'twenty-shared/ai';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { z } from 'zod';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

const TYPE_DESCRIPTIONS: Partial<
  Record<SettingsFormAiEditableField['type'], string>
> = {
  ICON: ' A Tabler icon name, PascalCase with the Icon prefix, such as IconBuildingSkyscraper.',
  LIST: ' The whole list, in order: include every item to keep.',
  MULTI_SELECT: ' The whole selection, in order: include every option to keep.',
};

const FITTING_ICON_DESCRIPTION =
  ' Whenever you fill or rename the form, also set one that matches what it describes.';

const buildValueSchema = ({
  type,
  options,
  itemColors,
}: Pick<SettingsFormAiEditableField, 'type' | 'options' | 'itemColors'>) => {
  switch (type) {
    case 'SELECT': {
      const optionValues = options?.map(({ value }) => value) ?? [];

      return isNonEmptyArray(optionValues) ? z.enum(optionValues) : z.null();
    }
    case 'MULTI_SELECT': {
      const optionValues = options?.map(({ value }) => value) ?? [];

      return isNonEmptyArray(optionValues)
        ? z.array(z.enum(optionValues)).max(2000)
        : z.array(z.string()).max(0);
    }
    case 'LIST':
      return z
        .array(
          z
            .object({
              label: z.string().trim().min(1),
              value: z
                .string()
                .optional()
                .describe(
                  'The value of an item that already has one, to keep even when you rename it. Leave it out for a new item.',
                ),
              ...(isNonEmptyArray(itemColors) && {
                color: z.enum(itemColors).optional(),
              }),
            })
            .strict(),
        )
        .max(2000);
    default:
      return z.string();
  }
};

const buildFieldValueSchema = ({
  field: { label, description, type, isNullable, options, itemColors },
  isAutoSaved,
}: {
  field: Pick<
    SettingsFormAiEditableField,
    'label' | 'description' | 'type' | 'isNullable' | 'options' | 'itemColors'
  >;
  isAutoSaved: boolean;
}) => {
  const valueSchema = buildValueSchema({ type, options, itemColors });
  const optionsDescription = isNonEmptyArray(options)
    ? ` Options: ${options.map(({ value, label: optionLabel }) => `${value} (${optionLabel})`).join(', ')}.`
    : '';
  const itemColorsDescription = isNonEmptyArray(itemColors)
    ? ` Item colors: ${itemColors.join(', ')}.`
    : '';

  const fittingIconDescription =
    type === 'ICON' && !isAutoSaved ? FITTING_ICON_DESCRIPTION : '';

  return (isNullable ? valueSchema.nullable() : valueSchema)
    .optional()
    .describe(
      `${label}${isNonEmptyString(description) ? `: ${description}` : ''}.${TYPE_DESCRIPTIONS[type] ?? ''}${fittingIconDescription}${optionsDescription}${itemColorsDescription}`,
    );
};

export const createUpdateFormFieldsTool = ({
  editableFields,
  isAutoSaved,
  onUpdate,
}: {
  editableFields: SettingsFormAiEditableField[];
  isAutoSaved: boolean;
  onUpdate: (update: SettingsFormAiForm['values']) => void;
}) => ({
  description: `Put values in the person's form when you finish. ${isAutoSaved ? 'They are saved right away.' : 'They stay unsaved until the person saves the form.'} Pass only the fields to change; each value replaces the whole field.`,
  inputSchema: z
    .object(
      Object.fromEntries(
        editableFields.map((field) => [
          field.name,
          buildFieldValueSchema({ field, isAutoSaved }),
        ]),
      ),
    )
    .strict(),
  execute: async (
    input: Record<string, SettingsFormAiValue | undefined>,
  ): Promise<ToolOutput> => {
    const updatedFields = editableFields.filter(
      ({ name }) => !isUndefined(input[name]),
    );

    if (!isNonEmptyArray(updatedFields)) {
      return {
        success: false,
        message: 'Nothing was sent to the form',
        error: 'Pass at least one editable field.',
      };
    }

    onUpdate(
      Object.fromEntries(
        updatedFields.map(({ name, isNullable }) => [
          name,
          isNullable && isString(input[name]) && !isNonEmptyString(input[name])
            ? null
            : (input[name] ?? null),
        ]),
      ),
    );

    return {
      success: true,
      message: `Sent to the form: ${updatedFields.map(({ label }) => label).join(', ')}. ${isAutoSaved ? 'The form saves it.' : 'The person saves it themselves.'}`,
    };
  },
});
