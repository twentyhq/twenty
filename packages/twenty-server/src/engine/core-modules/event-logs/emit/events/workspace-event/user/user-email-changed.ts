import { z } from 'zod';

import { registerEvent } from 'src/engine/core-modules/event-logs/emit/events/workspace-event/track';

export const USER_EMAIL_CHANGED_EVENT = 'UserEmailChanged' as const;

export const userEmailChangedSchema = z.strictObject({
  event: z.literal(USER_EMAIL_CHANGED_EVENT),
  properties: z.strictObject({
    action: z.enum(['email_change_requested', 'email_changed']),
    previousEmail: z.string(),
    newEmail: z.string(),
    impersonatorUserWorkspaceId: z.string().optional(),
  }),
});

export type UserEmailChangedTrackEvent = z.infer<typeof userEmailChangedSchema>;

registerEvent(USER_EMAIL_CHANGED_EVENT, userEmailChangedSchema);
