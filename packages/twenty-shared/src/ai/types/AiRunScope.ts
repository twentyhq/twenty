import { type z } from 'zod';

import { type currentAiRunScopeSchema } from '@/application/internal/currentAiRunScopeSchema';

export type AiRunScope = z.infer<typeof currentAiRunScopeSchema>;
