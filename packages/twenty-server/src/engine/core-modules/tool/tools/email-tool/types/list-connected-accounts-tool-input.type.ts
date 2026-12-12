import { type z } from 'zod';

import { type ListConnectedAccountsToolInputZodSchema } from 'src/engine/core-modules/tool/tools/email-tool/list-connected-accounts-tool.schema';

export type ListConnectedAccountsToolInput = z.infer<
  typeof ListConnectedAccountsToolInputZodSchema
>;
