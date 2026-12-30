import { type z } from 'zod';

import { type executorSocketUsageSchema } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/zod-schemas/executor-socket-usage.zod-schema';

export type ExecutorSocketUsage = z.infer<typeof executorSocketUsageSchema>;
