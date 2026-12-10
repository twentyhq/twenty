import { z } from 'zod';

import { INBOX_ATTENTION_LEVELS } from '@/ai/constants/inbox-attention-levels.const';
import { INBOX_PREFERENCE_KEYS } from '@/ai/constants/inbox-preference-keys.const';

export const getInboxPreferenceScopeSchema = () =>
  z.partialRecord(
    z.enum(INBOX_PREFERENCE_KEYS),
    z.strictObject({
      badge: z.enum(INBOX_ATTENTION_LEVELS).optional(),
      push: z.boolean().optional(),
    }),
  );
