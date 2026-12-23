import { type z } from 'zod';

import { type legacyAiRunScopeSchema } from '@/ai/schemas/internal/legacy-ai-run-scope-schema';

export type LegacyAiRunScope = z.infer<typeof legacyAiRunScopeSchema>;

export type LegacyAiRunScopeObjectPermission = NonNullable<
  LegacyAiRunScope['objectPermissions']
>[number];

export type LegacyAiRunScopeFieldPermission = NonNullable<
  LegacyAiRunScope['fieldPermissions']
>[number];
