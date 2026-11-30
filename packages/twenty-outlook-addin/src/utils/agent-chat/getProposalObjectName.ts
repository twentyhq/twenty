import { isNonEmptyString } from '@sniptt/guards';
import { type ProposedToolCall } from 'twenty-shared/ai';

export const getProposalObjectName = (
  proposal: ProposedToolCall,
): string | null => {
  if (isNonEmptyString(proposal.objectNameSingular)) {
    return proposal.objectNameSingular;
  }

  const { objectName } = proposal.arguments;

  return isNonEmptyString(objectName) ? objectName : null;
};
