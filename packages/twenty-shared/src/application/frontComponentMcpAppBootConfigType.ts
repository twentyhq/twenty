import type z from 'zod';

import { type frontComponentMcpAppBootConfigSchema } from '@/application/frontComponentMcpAppBootConfigSchema';

export type FrontComponentMcpAppBootConfig = z.infer<
  typeof frontComponentMcpAppBootConfigSchema
>;
