import type z from 'zod';

import { type frontComponentMcpAppSessionSchema } from '@/application/frontComponentMcpAppSessionSchema';

export type FrontComponentMcpAppSession = z.infer<
  typeof frontComponentMcpAppSessionSchema
>;
