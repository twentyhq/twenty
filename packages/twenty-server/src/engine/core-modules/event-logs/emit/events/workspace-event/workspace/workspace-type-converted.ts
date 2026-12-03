import { z } from 'zod';

import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';
import { registerEvent } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/track';
import { WorkspaceType } from 'src/engine/core-modules/workspace/types/workspace-type.type';

export const WORKSPACE_TYPE_CONVERTED_EVENT =
  'Workspace Type Converted' as const;
export const workspaceTypeConvertedSchema = z.strictObject({
  event: z.literal(WORKSPACE_TYPE_CONVERTED_EVENT),
  properties: z.strictObject({
    workspaceType: z.enum(WorkspaceType),
    previousPlanKey: z.enum(BillingPlanKey).optional(),
  }),
});

export type WorkspaceTypeConvertedTrackEvent = z.infer<
  typeof workspaceTypeConvertedSchema
>;

registerEvent(WORKSPACE_TYPE_CONVERTED_EVENT, workspaceTypeConvertedSchema);
