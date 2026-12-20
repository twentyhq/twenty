import { type z } from 'zod';

import { type EmailToolInputZodSchema } from 'src/engine/core-modules/tool/tools/email-tool/email-tool.schema';

export type SeededEmail = {
  to: string;
  cc?: string;
  subject: string;
  body: z.input<typeof EmailToolInputZodSchema>['body'];
};
