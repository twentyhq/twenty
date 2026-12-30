import { z } from 'zod';

export const executorOutboundRefusalsSchema = z.object({
  count: z.number().int().positive(),
  targets: z.array(z.string().max(255)).max(10),
});
