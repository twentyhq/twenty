import { type z } from 'zod';

import { type executorOutboundRefusalsSchema } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/zod-schemas/executor-outbound-refusals.zod-schema';

export type ExecutorOutboundRefusals = z.infer<
  typeof executorOutboundRefusalsSchema
>;
