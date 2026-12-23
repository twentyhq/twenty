import { z } from 'zod';

import { conditionalEvaluationNodeSchema } from '@/conditional-evaluation/validate/utils/conditionalEvaluationNodeSchema';
import { validateConditionalEvaluationNode } from '@/conditional-evaluation/validate/utils/validateConditionalEvaluationNode';

import { isDefined } from '@/utils';

import { baseTriggerSchema } from './base-trigger-schema';

export const workflowManualTriggerSchema = baseTriggerSchema
  .extend({
    type: z.literal('MANUAL'),
    settings: z
      .strictObject({
        objectType: z.string().optional(),
        outputSchema: z
          .looseObject({})
          .describe(
            'Schema defining the output data structure. With SINGLE_RECORD availability, the selected record is accessible via {{trigger.payload.fieldName}}. With BULK_RECORDS availability, the selected records are accessible via {{trigger.payload.<objectNamePlural>}} (e.g., {{trigger.payload.companies}}). When no record is selected, no record data is available.',
          ),
        icon: z.string().optional(),
        isPinned: z.boolean().optional(),
        availability: z
          .discriminatedUnion('type', [
            z.strictObject({
              type: z.literal('GLOBAL'),
              locations: z.array(z.string()).optional(),
            }),
            z.strictObject({
              type: z.literal('SINGLE_RECORD'),
              objectNameSingular: z.string(),
            }),
            z.strictObject({
              type: z.literal('BULK_RECORDS'),
              objectNameSingular: z.string(),
            }),
          ])
          .optional()
          .nullable(),
        conditionalAvailability: z
          .lazy(() => conditionalEvaluationNodeSchema)
          .optional()
          .nullable()
          .describe(
            'Rule deciding when the command is shown, only with SINGLE_RECORD availability. Leave empty to always show it.',
          ),
      })
      .superRefine((settings, ctx) => {
        if (!isDefined(settings.conditionalAvailability)) {
          return;
        }

        if (settings.availability?.type !== 'SINGLE_RECORD') {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['conditionalAvailability'],
            message:
              'conditionalAvailability is only supported with SINGLE_RECORD availability',
          });

          return;
        }

        const validationResult = validateConditionalEvaluationNode({
          node: settings.conditionalAvailability,
          metadataName: 'commandMenuItem',
        });

        if (!validationResult.isValid) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['conditionalAvailability'],
            message: validationResult.errorMessage,
          });
        }
      }),
  })
  .describe(
    'Manual trigger that can be launched by the user. If a record is selected when launched, it is accessible via {{trigger.payload.fieldName}}. If no record is selected, no record data is available.',
  );
