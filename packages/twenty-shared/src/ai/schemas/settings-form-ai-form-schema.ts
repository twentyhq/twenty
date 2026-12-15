import { z } from 'zod';

const settingsFormAiListItemSchema = z.object({
  label: z.string(),
  value: z.string().optional(),
  color: z.string().optional(),
});

const settingsFormAiEditableFieldSchema = z.object({
  name: z.string().min(1),
  label: z.string().min(1),
  description: z.string().optional(),
  type: z.enum(['TEXT', 'SELECT', 'MULTI_SELECT', 'ICON', 'LIST']),
  isNullable: z.boolean(),
  options: z
    .array(z.object({ value: z.string(), label: z.string() }))
    .max(2000)
    .optional(),
  itemColors: z.array(z.string()).max(100).optional(),
});

export const settingsFormAiFormSchema = z.object({
  editableFields: z.array(settingsFormAiEditableFieldSchema).min(1).max(50),
  values: z.record(
    z.string(),
    z
      .union([
        z.string(),
        z.array(z.union([z.string(), settingsFormAiListItemSchema])).max(2000),
      ])
      .nullable(),
  ),
  validationErrors: z
    .array(z.object({ field: z.string().nullable(), message: z.string() }))
    .max(50),
  context: z.record(z.string(), z.unknown()),
  isAutoSaved: z.boolean().optional(),
});
