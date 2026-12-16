import isEqual from 'lodash.isequal';
import {
  type ApplicationProposal,
  type ProposedToolCall,
} from 'twenty-shared/ai';
import { removeUndefinedFields } from 'twenty-shared/utils';

import { type PausingToolCompletionContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/types/pausing-tool-completion-context.type';
import { buildApplicationProposal } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/build-application-proposal.util';

// The URLs depend on who reads them, not on what the person approves
const toComparableProposal = ({
  logoUrl: _logoUrl,
  settingsUrl: _settingsUrl,
  ...application
}: ApplicationProposal) => {
  switch (application.action) {
    case 'updateVariable':
      return removeUndefinedFields(application.variable);
    // the card shows only these, so other app details changing must not block the approval
    case 'approvePermissions':
      return removeUndefinedFields({
        version: application.version,
        role: application.role,
      });
    default:
      return removeUndefinedFields(application);
  }
};

type ApplicationProposalRecheck =
  | { status: 'unchanged' | 'changed' }
  | { status: 'unreadable'; error: string };

export const recheckApplicationProposal = async ({
  proposal,
  executeTool,
}: {
  proposal: ProposedToolCall;
  executeTool: PausingToolCompletionContext['executeTool'];
}): Promise<ApplicationProposalRecheck> => {
  if (proposal.template !== 'application') {
    return { status: 'unchanged' };
  }

  const latest = await buildApplicationProposal({
    baseProposal: proposal,
    executeTool,
  });

  if ('error' in latest) {
    return { status: 'unreadable', error: latest.error };
  }

  const isUnchanged =
    latest.proposal.template === 'application' &&
    isEqual(
      toComparableProposal(proposal.application),
      toComparableProposal(latest.proposal.application),
    );

  return { status: isUnchanged ? 'unchanged' : 'changed' };
};
