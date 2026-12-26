import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';

export const formatWorkflowNames = (
  workflows: { name?: string | null }[],
): string =>
  workflows
    .map(({ name }) => (isNonEmptyString(name) ? name : t`Untitled`))
    .join(', ');
