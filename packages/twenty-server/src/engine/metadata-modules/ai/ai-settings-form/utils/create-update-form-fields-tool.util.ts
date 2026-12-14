import { isNonEmptyString, isUndefined } from '@sniptt/guards';
import { type SettingsFormAiEditableField } from 'twenty-shared/ai';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { z } from 'zod';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

const buildFieldValueSchema = ({
  label,
  description,
  type,
  isNullable,
  options,
}: Pick<
  SettingsFormAiEditableField,
  'label' | 'description' | 'type' | 'isNullable' | 'options'
>) => {
  const optionValues = options?.map(({ value }) => value) ?? [];
  const selectSchema = isNonEmptyArray(optionValues)
    ? z.enum(optionValues)
    : z.null();
  const valueSchema = type === 'SELECT' ? selectSchema : z.string();
  const iconDescription =
    type === 'ICON'
      ? ' A Tabler icon name, PascalCase with the Icon prefix, such as IconBuildingSkyscraper. Whenever you fill or rename the form, also set one that matches what it describes.'
      : '';
  const optionsDescription = isNonEmptyArray(options)
    ? ` Options: ${options.map(({ value, label: optionLabel }) => `${value} (${optionLabel})`).join(', ')}.`
    : '';

  return (isNullable ? valueSchema.nullable() : valueSchema)
    .optional()
    .describe(
      `${label}${isNonEmptyString(description) ? `: ${description}` : ''}.${iconDescription}${optionsDescription}`,
    );
};

export const createUpdateFormFieldsTool = ({
  editableFields,
  onUpdate,
}: {
  editableFields: SettingsFormAiEditableField[];
  onUpdate: (update: Record<string, string | null>) => void;
}) => ({
  description:
    "Put values in the person's form when you finish. They stay unsaved until the person saves the form. Pass only the fields to change; each value replaces the whole field.",
  inputSchema: z
    .object(
      Object.fromEntries(
        editableFields.map((field) => [
          field.name,
          buildFieldValueSchema(field),
        ]),
      ),
    )
    .strict(),
  execute: async (
    input: Record<string, string | null | undefined>,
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
          isNullable && !isNonEmptyString(input[name])
            ? null
            : (input[name] ?? null),
        ]),
      ),
    );

    return {
      success: true,
      message: `Sent to the form: ${updatedFields.map(({ label }) => label).join(', ')}. The person saves it themselves.`,
    };
  },
});
