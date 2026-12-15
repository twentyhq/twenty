import {
  recordFilterSchema,
  recordSortSchema,
  workflowActionSchema,
  workflowFindRecordsActionSchema,
  workflowFindRecordsActionSettingsSchema,
} from 'twenty-shared/workflow';
import { z } from 'zod';

const recordFilterToolInputSchema = recordFilterSchema.extend({
  fieldMetadataId: z
    .string()
    .optional()
    .describe('The id of the field to filter on. Use fieldName instead.'),
  fieldName: z
    .string()
    .optional()
    .describe(
      'The field to filter on, by name on the step\'s object, such as "createdAt".',
    ),
  relationTargetFieldName: z
    .string()
    .optional()
    .describe(
      'For a relation field, the field of the related record to filter on, by name.',
    ),
});

const recordSortToolInputSchema = recordSortSchema.extend({
  fieldMetadataId: z
    .string()
    .optional()
    .describe('The id of the field to sort on. Use fieldName instead.'),
  fieldName: z
    .string()
    .optional()
    .describe("The field to sort on, by name on the step's object."),
});

const findRecordsInputSchema =
  workflowFindRecordsActionSettingsSchema.shape.input;

const workflowFindRecordsActionToolInputSchema =
  workflowFindRecordsActionSchema.extend({
    settings: workflowFindRecordsActionSettingsSchema.extend({
      input: findRecordsInputSchema.extend({
        filter: z
          .object({
            recordFilterGroups:
              findRecordsInputSchema.shape.filter.unwrap().shape
                .recordFilterGroups,
            recordFilters: z.array(recordFilterToolInputSchema).optional(),
          })
          .optional(),
        orderBy: z
          .strictObject({
            recordSorts: z.array(recordSortToolInputSchema).optional(),
          })
          .optional(),
      }),
    }),
  });

// Steps as save_workflow takes them: Find Records filters and sorts also take fields by name
export const workflowStepToolInputSchema = z.discriminatedUnion('type', [
  workflowFindRecordsActionToolInputSchema,
  ...workflowActionSchema.options.filter(
    (option) => option !== workflowFindRecordsActionSchema,
  ),
]);

export type WorkflowStepToolInput = z.infer<typeof workflowStepToolInputSchema>;

export type FindRecordsStepToolInput = z.infer<
  typeof workflowFindRecordsActionToolInputSchema
>;
