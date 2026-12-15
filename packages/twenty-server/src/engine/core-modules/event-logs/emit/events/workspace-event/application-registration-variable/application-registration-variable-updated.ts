import { z } from 'zod';

import { registerEvent } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/track';

export const APPLICATION_REGISTRATION_VARIABLE_UPDATED_EVENT =
  'ApplicationRegistrationVariableUpdated' as const;

// Records which key changed and how, never the value.
export const applicationRegistrationVariableUpdatedSchema = z.strictObject({
  event: z.literal(APPLICATION_REGISTRATION_VARIABLE_UPDATED_EVENT),
  properties: z.strictObject({
    applicationRegistrationId: z.string(),
    variableId: z.string(),
    key: z.string(),
    isSecret: z.boolean(),
    changes: z.array(z.enum(['valueSet', 'valueCleared', 'description'])),
    source: z.enum(['adminPanel', 'workspace', 'application']),
    callingApplicationId: z.string().optional(),
  }),
});

export type ApplicationRegistrationVariableUpdatedTrackEvent = z.infer<
  typeof applicationRegistrationVariableUpdatedSchema
>;

registerEvent(
  APPLICATION_REGISTRATION_VARIABLE_UPDATED_EVENT,
  applicationRegistrationVariableUpdatedSchema,
);
