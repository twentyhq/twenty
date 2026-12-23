import { z } from 'zod';

import { currentAiRunScopeSchema } from '@/ai/schemas/internal/current-ai-run-scope-schema';
import { legacyAiRunScopeSchema } from '@/ai/schemas/internal/legacy-ai-run-scope-schema';
import { fromLegacyAiRunScope } from '@/ai/utils/from-legacy-ai-run-scope.util';

// ungranted is denied, but members and system objects stay readable; an application the scope does not list follows canAccessAllApplications
export const aiRunScopeSchema = z.union([
  currentAiRunScopeSchema,
  legacyAiRunScopeSchema.transform(fromLegacyAiRunScope),
]);
