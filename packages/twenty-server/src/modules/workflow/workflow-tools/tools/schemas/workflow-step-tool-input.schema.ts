import {
  recordFilterSchema,
  recordSortSchema,
  workflowActionSchema,
  workflowFindRecordsActionSchema,
  workflowFindRecordsActionSettingsSchema,
} from 'twenty-shared/workflow';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

// get_workflow returns ids, so an edit may add a name beside a stale id: refuse rather than keep either
const NAME_OR_ID_MESSAGE = 'Send the field by name or by id, not both.';

const recordFilterToolInputSchema = recordFilterSchema
  .extend({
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
  })
  .refine(
    ({
      fieldName,
      fieldMetadataId,
      relationTargetFieldName,
      relationTargetFieldMetadataId,
    }) =>
      !(isDefined(fieldName) && isDefined(fieldMetadataId)) &&
      !(
        isDefined(relationTargetFieldName) &&
        isDefined(relationTargetFieldMetadataId)
      ),
    { message: NAME_OR_ID_MESSAGE },
  );

const recordSortToolInputSchema = recordSortSchema
  .extend({
    fieldMetadataId: z
      .string()
      .optional()
      .describe('The id of the field to sort on. Use fieldName instead.'),
    fieldName: z
      .string()
      .optional()
      .describe("The field to sort on, by name on the step's object."),
  })
  .refine(
    ({ fieldName, fieldMetadataId }) =>
      !(isDefined(fieldName) && isDefined(fieldMetadataId)),
    { message: NAME_OR_ID_MESSAGE },
  );

const findRecordsInputSchema =
  workflowFindRecordsActionSettingsSchema.shape.input;

const workflowFindRecordsActionToolInputSchema =
  workflowFindRecordsActionSchema.extend({
    settings: workflowFindRecordsActionSettingsSchema.extend({
      input: findRecordsInputSchema.extend({
        filter: findRecordsInputSchema.shape.filter
          .unwrap()
          .extend({
            recordFilters: z.array(recordFilterToolInputSchema).optional(),
          })
          .optional(),
        orderBy: findRecordsInputSchema.shape.orderBy
          .unwrap()
          .extend({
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
