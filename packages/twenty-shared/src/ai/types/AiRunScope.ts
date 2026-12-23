import { type z } from 'zod';

import { type currentAiRunScopeSchema } from '@/ai/schemas/internal/current-ai-run-scope-schema';

export type AiRunScope = z.infer<typeof currentAiRunScopeSchema>;
