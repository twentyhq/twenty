import { type z } from 'zod';

import { type emailBodyBlockSchema } from 'src/engine/core-modules/email/schemas/email-body-block.schema';

export type EmailBodyBlock = z.infer<typeof emailBodyBlockSchema>;
