import { z } from 'zod';

const settingsFormAiEditableFieldSchema = z.object({
  name: z.string().min(1),
  label: z.string().min(1),
  description: z.string().optional(),
  type: z.enum(['TEXT', 'SELECT', 'ICON']),
  isNullable: z.boolean(),
  options: z
    .array(z.object({ value: z.string(), label: z.string() }))
    .max(2000)
    .optional(),
});

export const settingsFormAiFormSchema = z.object({
  editableFields: z.array(settingsFormAiEditableFieldSchema).min(1).max(50),
  values: z.record(z.string(), z.string().nullable()),
  validationErrors: z
    .array(z.object({ field: z.string().nullable(), message: z.string() }))
    .max(50),
  context: z.record(z.string(), z.unknown()),
});
