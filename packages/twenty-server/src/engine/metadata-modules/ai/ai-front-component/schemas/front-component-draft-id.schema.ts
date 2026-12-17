import { z } from 'zod';

export const frontComponentDraftIdSchema = z.strictObject({
  draftId: z.string().uuid(),
});
