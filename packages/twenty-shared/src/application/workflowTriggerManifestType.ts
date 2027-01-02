import { z } from 'zod';

import { TRIGGER_DATABASE_EVENT_ACTIONS } from '@/application/constants/TriggerDatabaseEventActions';
import { TRIGGER_DATABASE_EVENT_ACTIONS_WITH_WATCHED_FIELDS } from '@/application/constants/TriggerDatabaseEventActionsWithWatchedFields';
import {
  workflowManifestPositionSchema,
  workflowStepFilterManifestSchema,
} from '@/application/workflowStepManifestType';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { isNonEmptyArray } from '@/utils/array/isNonEmptyArray';
import { isDefined } from '@/utils/validation/isDefined';
import { workflowAppEventTriggerSchema } from '@/workflow/schemas/app-event-trigger-schema';
import { workflowCronTriggerSchema } from '@/workflow/schemas/cron-trigger-schema';
import { stepFilterGroupSchema } from '@/workflow/schemas/step-filter-group-schema';
import { workflowWebhookTriggerSchema } from '@/workflow/schemas/webhook-trigger-schema';

const workflowTriggerFilterManifestSchema = z.strictObject({
  stepFilterGroups: z.array(stepFilterGroupSchema),
  stepFilters: z.array(
    workflowStepFilterManifestSchema.extend({
      operand: z.enum(ViewFilterOperand),
    }),
  ),
});

const addWorkflowTriggerFilterManifestIssues = ({
  filter,
  context,
}: {
  filter: z.infer<typeof workflowTriggerFilterManifestSchema> | undefined;
  context: z.RefinementCtx;
}) => {
  if (!isDefined(filter)) {
    return;
  }

  const parentIdByStepFilterGroupId = new Map<string, string | undefined>();

  filter.stepFilterGroups.forEach((stepFilterGroup, index) => {
    if (parentIdByStepFilterGroupId.has(stepFilterGroup.id)) {
      context.addIssue({
        code: 'custom',
        path: ['filter', 'stepFilterGroups', index, 'id'],
        message: `Filter group ${stepFilterGroup.id} is declared more than once`,
      });
    }

    parentIdByStepFilterGroupId.set(
      stepFilterGroup.id,
      stepFilterGroup.parentStepFilterGroupId,
    );
  });

  filter.stepFilterGroups.forEach((stepFilterGroup, index) => {
    const parentId = stepFilterGroup.parentStepFilterGroupId;
    const path = [
      'filter',
      'stepFilterGroups',
      index,
      'parentStepFilterGroupId',
    ];

    if (!isDefined(parentId)) {
      return;
    }

    if (!parentIdByStepFilterGroupId.has(parentId)) {
      context.addIssue({
        code: 'custom',
        path,
        message: `Filter group ${parentId} is not declared in stepFilterGroups`,
      });

      return;
    }

    const visitedIds = new Set([stepFilterGroup.id]);

    for (
      let ancestorId: string | undefined = parentId;
      isDefined(ancestorId);
      ancestorId = parentIdByStepFilterGroupId.get(ancestorId)
    ) {
      if (visitedIds.has(ancestorId)) {
        context.addIssue({
          code: 'custom',
          path,
          message: `Filter group ${stepFilterGroup.id} is not reachable from a root group`,
        });

        return;
      }

      visitedIds.add(ancestorId);
    }
  });

  filter.stepFilters.forEach((stepFilter, index) => {
    if (!parentIdByStepFilterGroupId.has(stepFilter.stepFilterGroupId)) {
      context.addIssue({
        code: 'custom',
        path: ['filter', 'stepFilters', index, 'stepFilterGroupId'],
        message: `Filter group ${stepFilter.stepFilterGroupId} is not declared in stepFilterGroups`,
      });
    }
  });
};

const manualTriggerAvailabilityManifestSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('GLOBAL') }),
  z.strictObject({
    type: z.literal('SINGLE_RECORD'),
    objectUniversalIdentifier: z.uuid(),
  }),
  z.strictObject({
    type: z.literal('BULK_RECORDS'),
    objectUniversalIdentifier: z.uuid(),
  }),
]);

const [
  dailyCronSettingsSchema,
  hourlyCronSettingsSchema,
  minutelyCronSettingsSchema,
  customCronSettingsSchema,
] = workflowCronTriggerSchema.shape.settings.options;

const cronTriggerSettingsManifestSchema = z.discriminatedUnion('type', [
  dailyCronSettingsSchema
    .omit({ outputSchema: true })
    .extend({ schedule: dailyCronSettingsSchema.shape.schedule.strict() })
    .strict(),
  hourlyCronSettingsSchema
    .omit({ outputSchema: true })
    .extend({ schedule: hourlyCronSettingsSchema.shape.schedule.strict() })
    .strict(),
  minutelyCronSettingsSchema
    .omit({ outputSchema: true })
    .extend({ schedule: minutelyCronSettingsSchema.shape.schedule.strict() })
    .strict(),
  customCronSettingsSchema.omit({ outputSchema: true }).strict(),
]);

const [getRequestWebhookSettingsSchema, postRequestWebhookSettingsSchema] =
  workflowWebhookTriggerSchema.shape.settings.options;

const webhookTriggerSettingsManifestSchema = z.discriminatedUnion(
  'httpMethod',
  [
    getRequestWebhookSettingsSchema
      .omit({ outputSchema: true, authentication: true })
      .strict(),
    postRequestWebhookSettingsSchema
      .omit({
        outputSchema: true,
        expectedOutputSchema: true,
        authentication: true,
      })
      .strict(),
  ],
);

// Optional because the workflow builder stores triggers without one
const baseTriggerShape = {
  universalIdentifier: z.uuid().optional(),
  name: z.string().min(1).optional(),
  nextStepIds: z.array(z.uuid()).min(1),
  position: workflowManifestPositionSchema.nullable().optional(),
  outputSchema: z.record(z.string(), z.unknown()).optional(),
};

const workflowTriggerManifestOptions = [
  z.strictObject({
    ...baseTriggerShape,
    type: z.literal('MANUAL'),
    settings: z
      .strictObject({
        availability: manualTriggerAvailabilityManifestSchema.optional(),
        icon: z.string().optional(),
        isPinned: z.boolean().optional(),
      })
      .superRefine((settings, context) => {
        if (
          !isDefined(settings.availability) &&
          (isDefined(settings.icon) || isDefined(settings.isPinned))
        ) {
          context.addIssue({
            code: 'custom',
            path: ['availability'],
            message:
              'Set an availability for the icon and pin to show in the command menu',
          });
        }
      })
      .optional(),
  }),
  z.strictObject({
    ...baseTriggerShape,
    type: z.literal('CRON'),
    settings: cronTriggerSettingsManifestSchema,
  }),
  z.strictObject({
    ...baseTriggerShape,
    type: z.literal('DATABASE_EVENT'),
    settings: z
      .strictObject({
        objectUniversalIdentifier: z.uuid(),
        action: z.enum(TRIGGER_DATABASE_EVENT_ACTIONS),
        fieldUniversalIdentifiers: z.array(z.uuid()).optional(),
        filter: workflowTriggerFilterManifestSchema.optional(),
      })
      .superRefine((settings, context) => {
        if (
          isNonEmptyArray(settings.fieldUniversalIdentifiers) &&
          !TRIGGER_DATABASE_EVENT_ACTIONS_WITH_WATCHED_FIELDS.includes(
            settings.action,
          )
        ) {
          context.addIssue({
            code: 'custom',
            path: ['fieldUniversalIdentifiers'],
            message: `Watched fields only apply to ${TRIGGER_DATABASE_EVENT_ACTIONS_WITH_WATCHED_FIELDS.join(' and ')} events`,
          });
        }

        addWorkflowTriggerFilterManifestIssues({
          filter: settings.filter,
          context,
        });
      }),
  }),
  z.strictObject({
    ...baseTriggerShape,
    type: z.literal('WEBHOOK'),
    settings: webhookTriggerSettingsManifestSchema,
  }),
  z.strictObject({
    ...baseTriggerShape,
    type: z.literal('APP_EVENT'),
    settings: workflowAppEventTriggerSchema.shape.settings
      .omit({ outputSchema: true, filter: true, connectedAccountId: true })
      .extend({ filter: workflowTriggerFilterManifestSchema.optional() })
      .strict()
      .superRefine((settings, context) =>
        addWorkflowTriggerFilterManifestIssues({
          filter: settings.filter,
          context,
        }),
      ),
  }),
] as const;

export const APPLICATION_WORKFLOW_TRIGGER_TYPES: readonly string[] =
  workflowTriggerManifestOptions.map((option) => option.shape.type.value);

export const workflowTriggerManifestSchema = z.discriminatedUnion(
  'type',
  workflowTriggerManifestOptions,
  {
    error: (issue) =>
      issue.code === 'invalid_union'
        ? `Unsupported trigger type. Application workflows support: ${APPLICATION_WORKFLOW_TRIGGER_TYPES.join(', ')}`
        : undefined,
  },
);

export type WorkflowTriggerManifest = z.infer<
  typeof workflowTriggerManifestSchema
>;
