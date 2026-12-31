import { t } from '@lingui/core/macro';

import {
  type CoreAgentFormValues,
  coreAgentFormSchema,
} from '@/object-core/agents/validation-schemas/coreAgentFormSchema';

export const getCoreAgentDraftError = (draft: CoreAgentFormValues) => {
  const validation = coreAgentFormSchema.safeParse(draft);

  if (validation.success) {
    return undefined;
  }

  const [issue] = validation.error.issues;

  switch (issue?.path[0]) {
    case 'label':
      return t`Agent name cannot be empty`;
    case 'prompt':
      return t`Instructions cannot be empty`;
    default:
      return issue?.message;
  }
};
